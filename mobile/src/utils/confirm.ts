import { Alert } from "react-native";

/** Promise-based native confirm dialog */
export const confirm = (title: string, message: string, confirmLabel = "Delete", destructive = true): Promise<boolean> =>
  new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
        { text: confirmLabel, style: destructive ? "destructive" : "default", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });

export const notify = (title: string, message?: string) => Alert.alert(title, message);
