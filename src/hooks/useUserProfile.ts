'use client';

import { useState, useCallback, useRef, useEffect, useTransition } from 'react';
import { UserProfile, UpdateUserProfileInput } from '@/core/entities/auth.entity';
import { getUserProfileUseCase } from '@/core/use-cases/auth/get-user-profile.use-case';
import { updateUserProfileUseCase } from '@/core/use-cases/auth/update-user-profile.use-case';
import { totalBackendFetcher } from '@/config/total_backend.adapter';
import { getCachedUserProfile, setCachedUserProfile } from '@/utils/userProfileCache';

// ✅ Refs compartidos a nivel de módulo para evitar llamadas duplicadas
const profileLoadedRef = { current: false };
const fetchingProfileRef = { current: false };

/**
 * Hook para gestionar el perfil del usuario autenticado.
 *
 * Ahora llama directamente a los use cases desde el cliente (no Server Actions).
 *
 * Características:
 * - Usa useTransition para estados de pending
 * - Llama directamente a use cases con totalBackendFetcher
 * - Mantiene cache de perfil para optimizar rendimiento
 * - Mantiene la misma interfaz pública (no rompe componentes existentes)
 * - Preserva estructura de errores del backend
 *
 * @returns Objeto con el perfil, estados de carga/error y funciones para obtener/actualizar
 */
export const useUserProfile = () => {
  // ✨ Inicializar con datos del cache si están disponibles
  const cachedProfile = getCachedUserProfile();
  const [profile, setProfile] = useState<UserProfile | null>(cachedProfile);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // ✅ Ref local para almacenar el perfil actual y evitar dependencias
  const profileRef = useRef<UserProfile | null>(cachedProfile);

  // Ref para trackear si ya se inicializó desde cache
  const initializedFromCacheRef = useRef(!!cachedProfile);

  /**
   * Obtiene el perfil del usuario autenticado desde el servidor.
   *
   * ✨ NUEVO: Verifica cache antes de hacer llamada HTTP
   */
  const fetchProfile = useCallback(async (force = false) => {
    // ✅ Evitar llamadas redundantes si ya se cargó y no es forzado (compartido a nivel de módulo)
    if (!force && profileLoadedRef.current && profileRef.current) {
      return profileRef.current;
    }

    // ✅ Evitar múltiples llamadas simultáneas (compartido a nivel de módulo)
    if (fetchingProfileRef.current) {
      // Retornar el perfil actual si hay una petición en curso
      return profileRef.current;
    }

    // ✨ NUEVO: Verificar cache primero (solo si no es forzado)
    if (!force) {
      const cachedProfile = getCachedUserProfile();
      if (cachedProfile) {
        // Si hay cache, actualizar estado y retornar
        setProfile(cachedProfile);
        profileRef.current = cachedProfile;
        profileLoadedRef.current = true;
        return cachedProfile;
      }
    }

    fetchingProfileRef.current = true;
    setLoading(true);
    setError(null);
    try {
      const userProfile = await getUserProfileUseCase(totalBackendFetcher);
      // ✨ NUEVO: Guardar en cache
      setCachedUserProfile(userProfile);

      setProfile(userProfile);
      profileRef.current = userProfile;
      profileLoadedRef.current = true;
      return userProfile;
    } catch (e: any) {
      const errorMessage = e?.message ?? 'Error al cargar el perfil del usuario';
      setError(errorMessage);
      profileLoadedRef.current = false; // Permitir reintento en caso de error
      throw e instanceof Error ? e : new Error(errorMessage);
    } finally {
      setLoading(false);
      fetchingProfileRef.current = false;
    }
  }, []); // Sin dependencias para evitar re-creaciones

  // ===== FUNCIONES AUXILIARES PARA updateProfile =====

  /**
   * Valida que el input tenga al menos un campo para actualizar
   */
  const validateUpdateInput = (input: UpdateUserProfileInput): void => {
    if (Object.keys(input).length === 0) {
      const error = new Error('No se proporcionaron campos para actualizar');
      (error as any).response = { status: 400 };
      setError(error.message);
      throw error;
    }
  };

  /**
   * Construye el perfil para cache preservando documentNumber y documentType
   */
  const buildProfileForCache = (updatedProfile: UserProfile): UserProfile => {
    return {
      ...updatedProfile,
      documentNumber: updatedProfile.documentNumber ?? profileRef.current?.documentNumber,
      documentType: updatedProfile.documentType ?? profileRef.current?.documentType,
    };
  };

  /**
   * Construye el perfil mergeado con los campos actualizados
   */
  const buildMergedProfile = (
    prevProfile: UserProfile,
    updatedProfile: UserProfile,
    fieldsToUpdate: Array<keyof UpdateUserProfileInput>
  ): UserProfile => {
    const hasNameUpdate = fieldsToUpdate.includes('firstName') || fieldsToUpdate.includes('lastName');
    const hasPhoneUpdate = fieldsToUpdate.includes('phoneNumber');
    const hasDepartmentUpdate = fieldsToUpdate.includes('departmentId');
    const hasMunicipalityUpdate = fieldsToUpdate.includes('municipalityId');

    return {
      ...prevProfile,
      ...(hasNameUpdate && { fullName: updatedProfile.fullName }),
      ...(hasPhoneUpdate && { phoneNumber: updatedProfile.phoneNumber }),
      ...(hasDepartmentUpdate && {
        departmentId: updatedProfile.departmentId,
        department: updatedProfile.department,
      }),
      ...(hasMunicipalityUpdate && {
        municipalityId: updatedProfile.municipalityId,
        municipality: updatedProfile.municipality,
      }),
      documentNumber: updatedProfile.documentNumber ?? prevProfile.documentNumber,
      documentType: updatedProfile.documentType ?? prevProfile.documentType,
    };
  };

  /**
   * Actualiza el estado del perfil con merge parcial
   */
  const updateProfileState = (
    updatedProfile: UserProfile,
    fieldsToUpdate: Array<keyof UpdateUserProfileInput>
  ): void => {
    setProfile((prevProfile) => {
      if (!prevProfile) {
        profileRef.current = updatedProfile;
        return updatedProfile;
      }

      const mergedProfile = buildMergedProfile(prevProfile, updatedProfile, fieldsToUpdate);
      profileRef.current = mergedProfile;
      return mergedProfile;
    });
  };

  /**
   * Procesa la actualización del perfil
   */
  const processProfileUpdate = async (
    input: UpdateUserProfileInput
  ): Promise<UserProfile> => {
    validateUpdateInput(input);

    const fieldsToUpdate = Object.keys(input) as Array<keyof UpdateUserProfileInput>;
    const updatedProfile = await updateUserProfileUseCase(totalBackendFetcher, input);
    const profileToCache = buildProfileForCache(updatedProfile);

    setCachedUserProfile(profileToCache);
    updateProfileState(updatedProfile, fieldsToUpdate);

    return profileToCache;
  };

  /**
   * Actualiza el perfil del usuario autenticado.
   *
   * Llama directamente al use case desde el cliente.
   *
   * Actualiza solo los campos modificados en el estado local para optimizar
   * performance y evitar re-renders innecesarios. La respuesta completa del
   * backend se usa como fuente de verdad para los campos actualizados.
   *
   * @param input - Datos del perfil a actualizar (solo campos editables)
   * @returns Promise que resuelve con el perfil actualizado completo
   */
  const updateProfile = useCallback(
    async (input: UpdateUserProfileInput): Promise<UserProfile> => {
      return new Promise((resolve, reject) => {
        startTransition(async () => {
          setError(null);
          try {
            const profileToCache = await processProfileUpdate(input);
            resolve(profileToCache);
          } catch (e: any) {
            const errorMessage = e?.message ?? 'Error al actualizar el perfil';
            setError(errorMessage);
            reject(e instanceof Error ? e : new Error(errorMessage));
          }
        });
      });
    },
    [startTransition]
  );

  // ✅ Sincronizar profileRef cuando cambia profile
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  // ✨ NUEVO: Inicializar desde cache al montar si está disponible y no se ha inicializado
  useEffect(() => {
    if (!initializedFromCacheRef.current && !profile && !loading) {
      const cachedProfile = getCachedUserProfile();
      if (cachedProfile) {
        setProfile(cachedProfile);
        profileRef.current = cachedProfile;
        initializedFromCacheRef.current = true;
      }
    }
  }, [profile, loading]);

  return {
    profile,
    loading: Boolean(loading) || Boolean(isPending),
    error,
    fetchProfile,
    updateProfile,
  };
};
