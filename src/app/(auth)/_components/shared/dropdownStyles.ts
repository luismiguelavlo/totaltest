/**
 * Dropdown Styles Configuration
 *
 * This module provides inline styles for PrimeReact Dropdown components.
 * These styles are applied via the `panelStyle` and `itemTemplate` props.
 *
 * @module Styles
 * @author Senior Frontend Developer
 * @since 1.0.0
 *
 * @remarks
 * - Uses React inline style format (camelCase properties)
 * - Compatible with PrimeReact Dropdown component
 * - Styles are applied to elements rendered in document.body via appendTo
 * - `as const` ensures type safety and immutability
 *
 * @example
 * ```typescript
 * <Dropdown
 *   panelStyle={DROPDOWN_PANEL_STYLE}
 *   itemTemplate={(option) => (
 *     <div style={DROPDOWN_ITEM_STYLE}>{option.label}</div>
 *   )}
 * />
 * ```
 */

/**
 * Styles for individual dropdown items
 *
 * Applied to each option in the dropdown list via itemTemplate.
 * Provides hover effects and proper spacing.
 *
 * @constant
 * @type {React.CSSProperties}
 */
export const DROPDOWN_ITEM_STYLE = {
  display: 'flex',
  height: '31px',
  padding: '8px 12px',
  alignItems: 'center',
  alignSelf: 'stretch',
  width: '100%',
  color: '#FFFFFF',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  borderRadius: '4px',
  margin: '2px 4px',
  fontSize: '14px',
  fontStyle: 'normal',
  fontWeight: '300',
  lineHeight: 'normal',
  fontFamily: 'Urbanist',
} as const;

/**
 * Styles for the dropdown panel container
 *
 * Applied to the main panel that contains all dropdown items.
 * Uses dark theme colors consistent with the application design.
 *
 * @constant
 * @type {React.CSSProperties}
 *
 * @remarks
 * **IMPORTANT**:
 * - Use `backgroundColor` instead of `background` for React inline styles.
 * - High z-index (9999) ensures the dropdown appears above all other elements.
 * - `opacity: 1` and `visibility: visible` prevent animation issues.
 * React ignores invalid CSS properties in style objects.
 *
 * @since 1.0.0
 * @updated 1.0.1 - Added z-index, opacity, and visibility for better reliability
 */
export const DROPDOWN_PANEL_STYLE = {
  display: 'flex',
  minWidth: '250px',
  flexDirection: 'column' as const,
  alignItems: 'flex-start',
  borderRadius: '12px',
  border: '1px solid #3F3F46',
  backgroundColor: '#18181B',
  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.10), 0 2px 4px -2px rgba(0, 0, 0, 0.10)',
  padding: '8px',
  margin: '0',
  marginTop: '5px',
  opacity: 1,
  visibility: 'visible' as const,
  position: 'absolute' as const,
  zIndex: 9999,
} as const;
