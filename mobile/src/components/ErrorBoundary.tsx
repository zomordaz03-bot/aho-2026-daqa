import { Component, type ErrorInfo, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Text } from "react-native-paper";

type Props = { children: ReactNode };
type State = { error: Error | null };

/**
 * Top-level crash guard. Without it, a render error in any screen unmounts
 * the whole navigator and the user sees a blank white app.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[AHO] render error", error, info.componentStack);
    import("@/lib/crash-reporter").then((m) =>
      m.reportCrash(Object.assign(error, { stack: `${error.stack ?? ""}\n${info.componentStack ?? ""}` }), true),
    );
  }

  reset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <View style={styles.root}>
        <Text variant="titleMedium" style={{ fontWeight: "800" }}>
          حصلت مشكلة غير متوقعة
        </Text>
        <Text variant="bodyMedium" style={styles.body}>
          {error.message || "التطبيق مقدرش يكمّل العملية دي."}
        </Text>
        <Button mode="contained" onPress={this.reset}>
          إعادة المحاولة
        </Button>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 32 },
  body: { textAlign: "center", opacity: 0.8 },
});
