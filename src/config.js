export const config = {
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
  driveFolderId: import.meta.env.VITE_DRIVE_FOLDER_ID || '',
  spreadsheetId: import.meta.env.VITE_METADATA_SPREADSHEET_ID || '',
  publicFeedUrl: import.meta.env.VITE_PUBLIC_FEED_URL || '',
};

export const isGoogleConfigured = Boolean(
  config.googleClientId &&
    config.driveFolderId &&
    config.spreadsheetId &&
    config.publicFeedUrl,
);
