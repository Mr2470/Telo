import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type AppSettings = {
  /** When off, this client never asks the server to mark messages as read. */
  readReceipts: boolean;
  /** Vibrate briefly when a message is sent successfully. */
  vibrateOnSend: boolean;
};

export type AppSettingsContextType = {
  settings: AppSettings;
  loading: boolean;
  updateSetting: <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K],
  ) => Promise<void>;
};

const SETTINGS_KEY = "telo_settings";

const DEFAULT_SETTINGS: AppSettings = {
  readReceipts: true,
  vibrateOnSend: false,
};

const SettingsContext = createContext<AppSettingsContextType | null>(null);

/** Merges whatever is stored with the defaults, ignoring malformed entries. */
function readStoredSettings(value: string | null): AppSettings {
  if (!value) {
    return DEFAULT_SETTINGS;
  }

  try {
    const parsed = JSON.parse(value);

    if (!parsed || typeof parsed !== "object") {
      return DEFAULT_SETTINGS;
    }

    const stored = parsed as Partial<Record<keyof AppSettings, unknown>>;

    return {
      readReceipts:
        typeof stored.readReceipts === "boolean"
          ? stored.readReceipts
          : DEFAULT_SETTINGS.readReceipts,
      vibrateOnSend:
        typeof stored.vibrateOnSend === "boolean"
          ? stored.vibrateOnSend
          : DEFAULT_SETTINGS.vibrateOnSend,
    };
  } catch (error) {
    console.log("ERROR PARSING SETTINGS:", error);

    return DEFAULT_SETTINGS;
  }
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(SETTINGS_KEY);

        if (active) {
          setSettings(readStoredSettings(stored));
        }
      } catch (error) {
        console.log("ERROR LOADING SETTINGS:", error);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      active = false;
    };
  }, []);

  const updateSetting = useCallback(
    async <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
      let previous: AppSettings = DEFAULT_SETTINGS;

      setSettings((current) => {
        previous = current;

        return { ...current, [key]: value };
      });

      try {
        const stored = await AsyncStorage.getItem(SETTINGS_KEY);
        const next = { ...readStoredSettings(stored), [key]: value };

        await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch (error) {
        // Persisting failed: put the old value back so the UI never shows a
        // preference that was not actually saved.
        setSettings(previous);

        throw error;
      }
    },
    [],
  );

  const value = useMemo(
    () => ({ settings, loading, updateSetting }),
    [settings, loading, updateSetting],
  );

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);

  if (!context) {
    throw new Error("useSettings must be used inside SettingsProvider");
  }

  return context;
}
