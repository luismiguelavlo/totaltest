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
  lineHeight: 'normal'
} as const;

export const DROPDOWN_PANEL_STYLE = {
  display: 'flex',
  width: '250px',
  flexDirection: 'column',
  alignItems: 'flex-start',
  borderRadius: '12px',
  border: '1px solid #3F3F46',
  background: '#18181B',
  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.10), 0 2px 4px -2px rgba(0, 0, 0, 0.10)',
  padding: '8px',
  margin: '0',
   marginTop: '5px'
} as const;
