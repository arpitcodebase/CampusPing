export const colors = {
    primary: '#2F5DFF',
    primaryBg: '#E8EEFF',
    background: '#F5F7FB',
    card: '#FFFFFF',
    text: '#1B2333',
    muted: '#667085',
    border: '#D0D5DD',
    danger: '#D92D20',
    dangerBg: '#FDECEA',
    success: '#12B76A',
    successBg: '#E6F7EF',
    warning: '#F79009',
    warningBg: '#FEF3E2',
  };
  
  // Colour and label for each task state.
  export const statusStyles = {
    completed: { label: 'Completed', color: '#067647', bg: colors.successBg },
    overdue: { label: 'Overdue', color: '#B42318', bg: colors.dangerBg },
    urgent: { label: 'Due soon', color: '#B54708', bg: colors.warningBg },
    upcoming: { label: 'Upcoming', color: colors.primary, bg: colors.primaryBg },
  };