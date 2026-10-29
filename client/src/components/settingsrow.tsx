import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const ICON_COLOR = "#A66CFF";

/**
 * Grouped settings card. Children are separated automatically, matching the
 * card style already used on the profile screen.
 */
export function SettingsSection({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  const items = React.Children.toArray(children);

  return (
    <View style={styles.section}>
      {title ? <Text style={styles.sectionTitle}>{title}</Text> : null}

      <View style={styles.card}>
        {items.map((child, index) => (
          <View key={index}>
            {index > 0 ? <View style={styles.separator} /> : null}
            {child}
          </View>
        ))}
      </View>
    </View>
  );
}

export function SettingsRow({
  icon,
  label,
  value,
  description,
  onPress,
  loading,
}: {
  icon: IconName;
  label: string;
  value?: string;
  description?: string;
  onPress?: () => void;
  loading?: boolean;
}) {
  const content = (
    <View style={styles.row}>
      <Ionicons name={icon} size={22} color={ICON_COLOR} />

      <View style={styles.rowBody}>
        <Text style={styles.rowLabel} numberOfLines={1}>
          {label}
        </Text>

        {description ? (
          <Text style={styles.rowDescription}>{description}</Text>
        ) : null}
      </View>

      {loading ? (
        <ActivityIndicator size="small" color="#777887" />
      ) : value ? (
        <Text style={styles.rowValue} numberOfLines={1}>
          {value}
        </Text>
      ) : null}

      {onPress ? (
        <Ionicons name="chevron-forward" size={21} color="#777887" />
      ) : null}
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [pressed && styles.rowPressed]}
    >
      {content}
    </Pressable>
  );
}

export function SettingsSwitchRow({
  icon,
  label,
  description,
  value,
  onValueChange,
  disabled,
}: {
  icon: IconName;
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={[styles.row, disabled && styles.rowDisabled]}>
      <Ionicons name={icon} size={22} color={ICON_COLOR} />

      <View style={styles.rowBody}>
        <Text style={styles.rowLabel} numberOfLines={1}>
          {label}
        </Text>

        {description ? (
          <Text style={styles.rowDescription}>{description}</Text>
        ) : null}
      </View>

      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: "#3B3945", true: "#7627FF" }}
        thumbColor={value ? "#FFFFFF" : "#8B8A99"}
        ios_backgroundColor="#3B3945"
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 22,
  },

  sectionTitle: {
    marginBottom: 9,
    marginHorizontal: 34,
    color: "#8B8A99",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },

  card: {
    marginHorizontal: 18,
    backgroundColor: "#15141A",
    borderWidth: 1,
    borderColor: "#292332",
    borderRadius: 18,
    overflow: "hidden",
  },

  row: {
    minHeight: 66,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
  },

  rowPressed: {
    backgroundColor: "#1D1B23",
  },

  rowDisabled: {
    opacity: 0.55,
  },

  rowBody: {
    flex: 1,
    marginLeft: 15,
    marginRight: 10,
  },

  rowLabel: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "500",
  },

  rowDescription: {
    marginTop: 4,
    color: "#777887",
    fontSize: 12,
    lineHeight: 17,
  },

  rowValue: {
    maxWidth: 150,
    color: "#9997A3",
    fontSize: 14,
  },

  separator: {
    height: 1,
    marginHorizontal: 18,
    backgroundColor: "#27242F",
  },
});
