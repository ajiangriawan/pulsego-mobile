import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleResetPassword = async () => {
    if (!email) {
      Alert.alert("Gagal", "Email wajib diisi!");
      return;
    }

    setLoading(true);

    try {
      // GANTI URL NGROK KAMU DI SINI
      const response = await fetch(
        "https://gondola-overreach-equation.ngrok-free.dev/api/forgot-password",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "ngrok-skip-browser-warning": "true",
          },
          body: JSON.stringify({ email }),
        },
      );

      const result = await response.json();

      if (result.success) {
        Alert.alert(
          "Email Terkirim!",
          "Instruksi untuk mereset password telah dikirim ke email kamu. (Cek Inbox Mailtrap)",
          [{ text: "Kembali ke Login", onPress: () => router.back() }],
        );
      } else {
        Alert.alert("Gagal", result.message || "Email tidak ditemukan.");
      }
    } catch (error) {
      Alert.alert("Error", "Gagal terhubung ke server.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      <LinearGradient
        colors={["#1E6B2A", "#3A9E3F"]}
        style={styles.headerBackground}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Lupa Password?</Text>
        <Text style={styles.headerSubtitle}>
          Jangan khawatir! Masukkan email kamu di bawah.
        </Text>
      </LinearGradient>

      <KeyboardAvoidingView
        style={styles.formContainer}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.iconCircle}>
          <Ionicons name="mail-unread-outline" size={40} color="#3A9E3F" />
        </View>

        <Text style={styles.instructionText}>
          Kami akan mengirimkan instruksi beserta tautan aman untuk mereset
          password ke email yang terdaftar.
        </Text>

        <View style={styles.inputGroup}>
          <View style={styles.inputWrapper}>
            <Ionicons
              name="mail-outline"
              size={20}
              color="#9CA3AF"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              placeholder="Masukkan email kamu"
              placeholderTextColor="#9CA3AF"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.btnReset, loading && styles.btnResetDisabled]}
          onPress={handleResetPassword}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.btnResetText}>Kirim Link Reset</Text>
          )}
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  headerBackground: {
    height: 250,
    paddingTop:
      Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 20 : 60,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: "bold",
    color: "white",
    marginBottom: 8,
  },
  headerSubtitle: { fontSize: 15, color: "#DCFCE7", lineHeight: 22 },

  formContainer: {
    flex: 1,
    marginTop: -40,
    backgroundColor: "white",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 24,
    paddingTop: 40,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },

  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#DCFCE7",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: 20,
  },
  instructionText: {
    textAlign: "center",
    color: "#4B5563",
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 30,
  },

  inputGroup: { marginBottom: 24 },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 55,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, fontSize: 15, color: "#111827" },

  btnReset: {
    backgroundColor: "#3A9E3F",
    borderRadius: 16,
    height: 55,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#3A9E3F",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  btnResetDisabled: {
    backgroundColor: "#9CA3AF",
    shadowOpacity: 0,
    elevation: 0,
  },
  btnResetText: { color: "white", fontSize: 16, fontWeight: "bold" },
});
