import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import BASE_URL from "../../config"; // Pastikan path config.js mu benar

export default function ChatScreen() {
  const router = useRouter();
  const flatListRef = useRef(null);

  // State mengikuti struktur yang sama persis dengan Livewire kamu
  const [chatHistory, setChatHistory] = useState([
    {
      role: "model",
      parts: [
        {
          text: "Halo! 👋 Aku Asisten AI PulseGo. Ada yang bisa aku bantu seputar sewa lapangan terdekat atau cek jadwal kosong hari ini?",
        },
      ],
    },
  ]);

  const [userMessage, setUserMessage] = useState("");
  const [isAiTyping, setIsAiTyping] = useState(false);

  // Dummy koordinat (bisa kamu integrasikan dengan modul GPS React Native nanti)
  const lat = null;
  const lng = null;

  // Efek untuk auto-scroll setiap kali chatHistory berubah
  useEffect(() => {
    if (chatHistory.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [chatHistory, isAiTyping]);

  const submitMessage = async () => {
    if (!userMessage.trim()) return;

    const messageText = userMessage.trim();

    // 1. Tambahkan pesan user ke UI
    const updatedHistory = [
      ...chatHistory,
      { role: "user", parts: [{ text: messageText }] },
    ];

    setChatHistory(updatedHistory);
    setUserMessage("");
    setIsAiTyping(true);

    try {
      // 2. Kirim riwayat chat ke Laravel
      const response = await fetch(`${BASE_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify({
          chatHistory: updatedHistory,
          lat: lat,
          lng: lng,
        }),
      });

      const result = await response.json();

      if (result.success) {
        // 3. Tambahkan balasan AI ke UI
        setChatHistory((prev) => [
          ...prev,
          { role: "model", parts: [{ text: result.reply }] },
        ]);
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error(error);
      setChatHistory((prev) => [
        ...prev,
        {
          role: "model",
          parts: [
            {
              text: "Maaf, sepertinya aku sedang mengalami gangguan koneksi. Coba lagi sebentar ya! 😅",
            },
          ],
        },
      ]);
    } finally {
      setIsAiTyping(false);
    }
  };

  const renderMessage = ({ item }) => {
    const isUser = item.role === "user";
    return (
      <View
        style={[
          styles.messageBubble,
          isUser ? styles.userBubble : styles.aiBubble,
        ]}
      >
        {!isUser && (
          <Ionicons
            name="sparkles"
            size={14}
            color="#3A9E3F"
            style={styles.aiIcon}
          />
        )}
        <Text
          style={[styles.messageText, isUser ? styles.userText : styles.aiText]}
        >
          {item.parts[0].text}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        translucent
        backgroundColor="transparent"
      />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>PulseGo AI</Text>
          <Text style={styles.headerSubtitle}>Asisten Cerdas Lapanganmu</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* CHAT AREA */}
      <KeyboardAvoidingView
        style={styles.chatArea}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <FlatList
          ref={flatListRef}
          data={chatHistory}
          keyExtractor={(item, index) => index.toString()}
          renderItem={renderMessage}
          contentContainerStyle={styles.chatList}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            isAiTyping && (
              <View
                style={[
                  styles.messageBubble,
                  styles.aiBubble,
                  styles.typingBubble,
                ]}
              >
                <ActivityIndicator size="small" color="#3A9E3F" />
                <Text style={styles.typingText}>AI sedang mengetik...</Text>
              </View>
            )
          }
        />

        {/* INPUT AREA */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            placeholder="Tanya soal jadwal atau lapangan..."
            placeholderTextColor="#9CA3AF"
            value={userMessage}
            onChangeText={setUserMessage}
            multiline
            maxLength={1000}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              !userMessage.trim() && styles.sendButtonDisabled,
            ]}
            onPress={submitMessage}
            disabled={!userMessage.trim() || isAiTyping}
          >
            <Ionicons name="send" size={18} color="white" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop:
      Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 10 : 50,
    paddingBottom: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitleContainer: { alignItems: "center" },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#111827" },
  headerSubtitle: {
    fontSize: 11,
    color: "#3A9E3F",
    fontWeight: "bold",
    marginTop: 2,
  },

  chatArea: { flex: 1 },
  chatList: { padding: 20, paddingBottom: 40 },

  messageBubble: {
    maxWidth: "85%",
    padding: 14,
    borderRadius: 18,
    marginBottom: 16,
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: "#3A9E3F",
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    alignSelf: "flex-start",
    backgroundColor: "white",
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    flexDirection: "row",
  },

  messageText: { fontSize: 14, lineHeight: 22 },
  userText: { color: "white" },
  aiText: { color: "#374151", flexShrink: 1 },
  aiIcon: { marginRight: 8, marginTop: 2 },

  typingBubble: {
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  typingText: {
    fontSize: 12,
    color: "#6B7280",
    marginLeft: 8,
    fontStyle: "italic",
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 16,
    backgroundColor: "white",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    paddingBottom: Platform.OS === "ios" ? 30 : 16,
  },
  textInput: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    minHeight: 45,
    maxHeight: 100,
    fontSize: 14,
    color: "#111827",
  },
  sendButton: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: "#3A9E3F",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 12,
    marginBottom: 0,
  },
  sendButtonDisabled: { backgroundColor: "#D1D5DB" },
});
