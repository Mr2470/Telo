import { downloadAttachment, getAttachmentPreviewUri } from "@/utils/attachments";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

type Props = {
  id: string;
  fileUrl: string;
  fileType: string | null;
  filename: string;
};

export default function ChatAttachment({ id, fileUrl, fileType, filename }: Props) {
  const isImage = Boolean(
    fileType &&
      (["image/jpeg", "image/png", "image/gif", "image/webp"].includes(fileType) ||
        (fileType === "image/heic" && Platform.OS !== "web")),
  );
  const [uri, setUri] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    if (isImage) {
      getAttachmentPreviewUri(id, fileUrl, filename)
        .then((nextUri) => {
          if (active) {
            objectUrl = nextUri.startsWith("blob:") ? nextUri : null;
            setUri(nextUri);
          } else if (nextUri.startsWith("blob:")) {
            URL.revokeObjectURL(nextUri);
          }
        })
        .catch((loadError) => {
          if (active) {
            setError(loadError instanceof Error ? loadError.message : "Couldn't load image.");
          }
        });
    }
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileUrl, filename, id, isImage]);

  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      await downloadAttachment(id, fileUrl, filename, fileType);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Couldn't download this file.");
    } finally {
      setBusy(false);
    }
  };

  if (isImage) {
    return (
      <View style={styles.container}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View image ${filename}`}
          onPress={() => uri && setPreviewOpen(true)}
          style={styles.imageFrame}
        >
          {uri ? (
            <Image source={{ uri }} style={styles.image} resizeMode="cover" />
          ) : error ? (
            <Text style={styles.fileError}>Image unavailable</Text>
          ) : (
            <ActivityIndicator color="#CD84EA" />
          )}
        </Pressable>
        <View style={styles.captionRow}>
          <Text style={styles.filename} numberOfLines={1}>{filename}</Text>
          <Pressable onPress={download} disabled={busy} accessibilityRole="button" accessibilityLabel={`Download ${filename}`}>
            {busy ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Ionicons name="download-outline" size={19} color="#FFFFFF" />}
          </Pressable>
        </View>
        {error ? <Text style={styles.fileError}>{error}</Text> : null}
        <Modal
          visible={previewOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setPreviewOpen(false)}
        >
          <View style={styles.previewBackdrop}>
            <Pressable style={styles.closeButton} onPress={() => setPreviewOpen(false)} accessibilityRole="button" accessibilityLabel="Close image preview">
              <Ionicons name="close" size={25} color="#FFFFFF" />
            </Pressable>
            {uri ? <Image source={{ uri }} style={styles.fullImage} resizeMode="contain" /> : null}
            <Text style={styles.previewName}>{filename}</Text>
          </View>
        </Modal>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Pressable onPress={download} disabled={busy} style={styles.fileRow} accessibilityRole="button" accessibilityLabel={`Download ${filename}`}>
        <Ionicons name="document-text-outline" size={25} color="#E5B8F4" />
        <Text style={styles.filename} numberOfLines={2}>{filename}</Text>
        {busy ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Ionicons name="download-outline" size={19} color="#FFFFFF" />}
      </Pressable>
      {error ? <Text style={styles.fileError}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { minWidth: 170, maxWidth: 260 },
  imageFrame: { width: 226, height: 174, borderRadius: 12, backgroundColor: "#1C1B22", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  image: { width: "100%", height: "100%" },
  captionRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 7 },
  filename: { flex: 1, color: "#FFFFFF", fontSize: 13 },
  fileRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8, minWidth: 220 },
  fileError: { color: "#FFD0D0", fontSize: 12, marginTop: 4 },
  previewBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.95)", alignItems: "center", justifyContent: "center", padding: 20 },
  fullImage: { width: "100%", height: "80%" },
  closeButton: { position: "absolute", right: 20, top: 50, zIndex: 1, padding: 8 },
  previewName: { color: "#FFFFFF", marginTop: 12 },
});
