import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from "firebase/auth";
import { auth } from "../firebase";

const provider = new GoogleAuthProvider();
provider.addScope("https://www.googleapis.com/auth/drive.file");

let cachedAccessToken: string | null = null;
let isSigningIn = false;

export const initDriveAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const driveSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    provider.setCustomParameters({ prompt: "select_account" });
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Failed to get Google Drive access token from authentication.");
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error("Sign in error:", error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getDriveAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const driveLogout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

// Interface for Google Drive File Metadata
export interface DriveBackupFile {
  id: string;
  name: string;
  createdTime: string;
  size?: string;
}

/**
 * Creates and uploads a JSON backup of our student result portal data to Google Drive.
 */
export const uploadBackupToDrive = async (
  accessToken: string,
  backupData: any
): Promise<DriveBackupFile> => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const formattedDate = new Date().toLocaleDateString("bn-BD");
  const filename = `pushpokoli_backup_${timestamp}.json`;

  const metadata = {
    name: filename,
    mimeType: "application/json",
    description: `Pushpokoli Kindergarten Academic Backup created on ${formattedDate}`,
  };

  const boundary = "pushpokoli_backup_boundary_token_xyz";
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelim = `\r\n--${boundary}--`;

  const body =
    delimiter +
    "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
    JSON.stringify(metadata) +
    delimiter +
    "Content-Type: application/json\r\n\r\n" +
    JSON.stringify(backupData) +
    closeDelim;

  const url = "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart";

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body: body,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Drive upload failed: ${response.statusText} - ${errText}`);
  }

  const result = await response.json();
  return {
    id: result.id,
    name: result.name || filename,
    createdTime: new Date().toISOString(),
  };
};

/**
 * Lists all JSON backup files of this school portal stored in Google Drive
 */
export const listBackupsInDrive = async (accessToken: string): Promise<DriveBackupFile[]> => {
  const query = encodeURIComponent("name contains 'pushpokoli_backup_' and mimeType = 'application/json' and trashed = false");
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&orderBy=createdTime+desc&fields=files(id,name,createdTime,size)`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Drive fail to list files: ${response.statusText} - ${errText}`);
  }

  const result = await response.json();
  return result.files || [];
};

/**
 * Downloads a backup file's raw content as JSON from Google Drive
 */
export const downloadBackupFromDrive = async (
  accessToken: string,
  fileId: string
): Promise<any> => {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Drive fail to download content: ${response.statusText} - ${errText}`);
  }

  return response.json();
};

/**
 * Permanent deletion of a backup file from Google Drive
 */
export const deleteBackupFromDrive = async (
  accessToken: string,
  fileId: string
): Promise<void> => {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}`;

  const response = await fetch(url, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok && response.status !== 404) {
    const errText = await response.text();
    throw new Error(`Google Drive deletion status failed: ${response.statusText} - ${errText}`);
  }
};
