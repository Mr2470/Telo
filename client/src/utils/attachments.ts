import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import Messages from "../../script/main/messages";
import { API_URL, apiErrorFromResponse, getAccessToken } from "./api";

export const MAX_ATTACHMENT_SIZE = 25 * 1024 * 1024;
type PickedAsset = {
  uri: string;
  name: string;
  mimeType?: string | null;
  size?: number;
  file?: Blob | null;
};

export async function pickAndSendAttachment(receiver: string, isGroup: boolean) {
  const selection = await DocumentPicker.getDocumentAsync({
    type: "*/*",
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (selection.canceled || !selection.assets[0]) {
    return false;
  }

  const asset = selection.assets[0];
  if (asset.size !== undefined && asset.size > MAX_ATTACHMENT_SIZE) {
    throw new Error("Files must be 25 MB or smaller.");
  }

  return sendPickedAsset(receiver, isGroup, asset);
}

export async function pickAndSendPhoto(receiver: string, isGroup: boolean) {
  const selection = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    quality: 1,
  });
  if (selection.canceled || !selection.assets[0]) {
    return false;
  }

  const asset = selection.assets[0];
  if (asset.fileSize !== undefined && asset.fileSize > MAX_ATTACHMENT_SIZE) {
    throw new Error("Photos must be 25 MB or smaller.");
  }
  return sendPickedAsset(receiver, isGroup, {
    uri: asset.uri,
    name: asset.fileName || "photo",
    mimeType: asset.mimeType || "application/octet-stream",
    file: asset.file,
  });
}

async function sendPickedAsset(receiver: string, isGroup: boolean, asset: PickedAsset) {
  const response = await new Messages().send_attachment(receiver, isGroup, asset);
  if (!response) {
    throw new Error("You're signed out. Log in again to send files.");
  }
  return true;
}

function safeLocalName(name: string) {
  return name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").slice(0, 120) || "attachment";
}

async function attachmentRequest(fileUrl: string, download = false) {
  if (!fileUrl.startsWith("/messages/attachment/")) {
    throw new Error("This attachment link is invalid.");
  }
  const token = await getAccessToken();
  if (!token) {
    throw new Error("You're signed out. Log in again to access this file.");
  }

  const url = `${API_URL}${fileUrl}${download ? "?download=true" : ""}`;
  return { token, url };
}

async function fetchAttachment(url: string, token: string) {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) {
    throw await apiErrorFromResponse(response);
  }
  return response;
}

export async function getAttachmentPreviewUri(
  id: string,
  fileUrl: string,
  filename: string,
) {
  const { token, url } = await attachmentRequest(fileUrl);
  if (Platform.OS === "web") {
    const response = await fetchAttachment(url, token);
    return URL.createObjectURL(await response.blob());
  }

  const destination = new File(Paths.cache, `telo-${id}-${safeLocalName(filename)}`);
  const saved = await File.downloadFileAsync(url, destination, {
    headers: { Authorization: `Bearer ${token}` },
    idempotent: true,
  });
  return saved.uri;
}

export async function downloadAttachment(
  id: string,
  fileUrl: string,
  filename: string,
  fileType: string | null,
) {
  const { token, url } = await attachmentRequest(fileUrl, true);
  if (Platform.OS === "web") {
    const response = await fetchAttachment(url, token);
    const objectUrl = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    return;
  }

  const destination = new File(Paths.cache, `telo-${id}-${safeLocalName(filename)}`);
  const saved = await File.downloadFileAsync(url, destination, {
    headers: { Authorization: `Bearer ${token}` },
    idempotent: true,
  });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(saved.uri, {
      dialogTitle: `Open or save ${filename}`,
      mimeType: fileType ?? undefined,
    });
  } else {
    throw new Error("This device can't open or save the downloaded file.");
  }
}
