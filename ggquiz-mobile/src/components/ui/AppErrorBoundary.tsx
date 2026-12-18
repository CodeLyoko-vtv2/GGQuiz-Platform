import { Component, type ReactNode } from "react";
import { Text, View, Pressable } from "react-native";

// Không dùng useTheme (class component, và lỗi có thể đến từ chính theme): màu cố định, đọc được ở cả hai chế độ.
export class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn("GGQuiz UI error:", error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: "#0f1923", gap: 12 }}>
        <Text style={{ color: "#ece8e1", fontSize: 18, fontWeight: "700", textAlign: "center" }}>Đã có lỗi bất ngờ</Text>
        <Text style={{ color: "#9aa7b5", textAlign: "center" }}>Hãy thử tải lại màn hình này.</Text>
        <Pressable accessibilityRole="button" onPress={() => this.setState({ failed: false })} style={{ backgroundColor: "#ff4655", paddingVertical: 12, paddingHorizontal: 20 }}>
          <Text style={{ color: "#0f1923", fontWeight: "800" }}>Thử lại</Text>
        </Pressable>
      </View>
    );
  }
}
