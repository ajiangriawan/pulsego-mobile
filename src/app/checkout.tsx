import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Modal,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { WebView } from "react-native-webview"; // <-- Import WebView

export default function CheckoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const fieldId = params.field_id;
  const fieldName = params.field_name;
  const bookingDate = params.booking_date;
  const dpPercent = Number(params.dp_percent) || 50;

  const itemsString = params.items || "[]";
  const selectedItems = JSON.parse(itemsString);

  const [paymentType, setPaymentType] = useState("full");
  const [loading, setLoading] = useState(false);

  // === STATE UNTUK WEBVIEW PEMBAYARAN ===
  const [paymentUrl, setPaymentUrl] = useState(null);
  const [showPaymentWeb, setShowPaymentWeb] = useState(false);

  const subtotal = selectedItems.reduce((total, item) => total + item.price, 0);
  const tax = subtotal * 0.11;
  const grandTotal = subtotal + tax;

  const amountToPay =
    paymentType === "dp" ? grandTotal * (dpPercent / 100) : grandTotal;

  const handleProcessCheckout = async () => {
    setLoading(true);
    try {
      const token = await SecureStore.getItemAsync("userToken");
      if (!token) {
        Alert.alert("Akses Ditolak", "Silakan login terlebih dahulu.");
        router.replace("/login");
        return;
      }

      const payload = {
        field_id: fieldId,
        booking_date: bookingDate,
        payment_type: paymentType,
        subtotal: subtotal,
        items: selectedItems,
      };

      const response = await fetch(
        `https://gondola-overreach-equation.ngrok-free.dev/api/checkout`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
          body: JSON.stringify(payload),
        },
      );

      const result = await response.json();

      if (result.success) {
        // === PERUBAHAN: Buka WebView, BUKAN Browser HP ===
        setPaymentUrl(result.payment_url);
        setShowPaymentWeb(true);
      } else {
        Alert.alert("Gagal Checkout", result.message);
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Terjadi kesalahan sistem saat memproses checkout.");
    } finally {
      setLoading(false);
    }
  };

  // === FUNGSI MENUTUP WEBVIEW DAN PINDAH KE RIWAYAT ===
  const handleClosePayment = () => {
    setShowPaymentWeb(false);
    router.replace("/history");
  };

  // === FUNGSI DETEKSI URL (Jika sukses bayar, otomatis tutup) ===
  const handleNavChange = (navState) => {
    // Jika Midtrans mengarahkan ke link sukses/callback milikmu
    // (Kamu bisa menyesuaikan URL ini dengan callback di setting Midtrans)
    const url = navState.url;
    if (
      url.includes("transaction_status=settlement") ||
      url.includes("transaction_status=pending")
    ) {
      handleClosePayment();
    }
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
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* CARD RINCIAN PESANAN */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Rincian Pemesanan</Text>
          <View style={styles.rowItem}>
            <Text style={styles.rowLabel}>Lapangan</Text>
            <Text style={styles.rowValue}>{fieldName}</Text>
          </View>
          <View style={styles.rowItem}>
            <Text style={styles.rowLabel}>Tanggal</Text>
            <Text style={styles.rowValue}>{bookingDate}</Text>
          </View>

          <View style={styles.divider} />
          <Text style={styles.scheduleTitle}>Jam Bermain:</Text>
          {selectedItems.map((item, index) => (
            <View key={index} style={styles.rowItem}>
              <Text style={styles.scheduleTime}>
                • {item.start_time} - {item.end_time}
              </Text>
              <Text style={styles.schedulePrice}>
                Rp {item.price.toLocaleString("id-ID")}
              </Text>
            </View>
          ))}
        </View>

        {/* CARD METODE PEMBAYARAN */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Metode Pembayaran</Text>

          <TouchableOpacity
            style={[
              styles.paymentOption,
              paymentType === "full" ? styles.paymentOptionActive : null,
            ]}
            onPress={() => setPaymentType("full")}
          >
            <View style={styles.paymentOptionLeft}>
              <Ionicons
                name={
                  paymentType === "full"
                    ? "radio-button-on"
                    : "radio-button-off"
                }
                size={24}
                color={paymentType === "full" ? "#3A9E3F" : "#D1D5DB"}
              />
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.paymentOptionTitle}>
                  Bayar Lunas (100%)
                </Text>
                <Text style={styles.paymentOptionDesc}>
                  Bayar penuh sekarang, main tanpa beban.
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.paymentOption,
              paymentType === "dp" ? styles.paymentOptionActive : null,
              { marginBottom: 0 },
            ]}
            onPress={() => setPaymentType("dp")}
          >
            <View style={styles.paymentOptionLeft}>
              <Ionicons
                name={
                  paymentType === "dp" ? "radio-button-on" : "radio-button-off"
                }
                size={24}
                color={paymentType === "dp" ? "#3A9E3F" : "#D1D5DB"}
              />
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.paymentOptionTitle}>
                  Bayar DP ({dpPercent}%)
                </Text>
                <Text style={styles.paymentOptionDesc}>
                  Amankan slot, lunasi sisanya di tempat.
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* CARD RINCIAN HARGA */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Rincian Harga</Text>
          <View style={styles.rowItem}>
            <Text style={styles.rowLabel}>Subtotal</Text>
            <Text style={styles.rowValue}>
              Rp {subtotal.toLocaleString("id-ID")}
            </Text>
          </View>
          <View style={styles.rowItem}>
            <Text style={styles.rowLabel}>PPN (11%)</Text>
            <Text style={styles.rowValue}>
              Rp {tax.toLocaleString("id-ID")}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.rowItem}>
            <Text
              style={[
                styles.rowLabel,
                { fontWeight: "bold", color: "#111827" },
              ]}
            >
              Total Keseluruhan
            </Text>
            <Text style={[styles.rowValue, { fontWeight: "bold" }]}>
              Rp {grandTotal.toLocaleString("id-ID")}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* FOOTER */}
      <View style={styles.footer}>
        <View>
          <Text style={styles.footerLabel}>Total Tagihan Sekarang:</Text>
          <Text style={styles.footerPrice}>
            Rp {amountToPay.toLocaleString("id-ID")}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.btnCheckout}
          onPress={handleProcessCheckout}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.btnCheckoutText}>Bayar Sekarang</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* ==========================================
          MODAL WEBVIEW PEMBAYARAN MIDTRANS
          ========================================== */}
      <Modal
        visible={showPaymentWeb}
        animationType="slide"
        onRequestClose={handleClosePayment}
      >
        <View style={styles.modalWebHeader}>
          <Text style={styles.modalWebTitle}>Pembayaran</Text>
          <TouchableOpacity onPress={handleClosePayment}>
            <Text style={styles.modalWebClose}>Tutup</Text>
          </TouchableOpacity>
        </View>

        {paymentUrl ? (
          <WebView
            source={{ uri: paymentUrl }}
            style={{ flex: 1 }}
            onNavigationStateChange={handleNavChange}
            startInLoadingState={true}
            renderLoading={() => (
              <ActivityIndicator
                size="large"
                color="#3A9E3F"
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  marginLeft: -18,
                  marginTop: -18,
                }}
              />
            )}
          />
        ) : null}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F4F6" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop:
      Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 20 : 60,
    paddingBottom: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F9FAFB",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#111827" },
  content: { padding: 20, paddingBottom: 100 },
  card: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 16,
  },
  rowItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  rowLabel: { fontSize: 14, color: "#6B7280" },
  rowValue: { fontSize: 14, fontWeight: "600", color: "#111827" },
  divider: { height: 1, backgroundColor: "#E5E7EB", marginVertical: 12 },
  scheduleTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#4B5563",
    marginBottom: 8,
  },
  scheduleTime: { fontSize: 14, color: "#374151" },
  schedulePrice: { fontSize: 14, fontWeight: "bold", color: "#374151" },
  paymentOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginBottom: 12,
    backgroundColor: "#F9FAFB",
  },
  paymentOptionActive: { borderColor: "#3A9E3F", backgroundColor: "#F0FDF4" },
  paymentOptionLeft: { flexDirection: "row", alignItems: "center" },
  paymentOptionTitle: { fontSize: 14, fontWeight: "bold", color: "#111827" },
  paymentOptionDesc: { fontSize: 12, color: "#6B7280", marginTop: 2 },
  footer: {
    backgroundColor: "white",
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingBottom: Platform.OS === "ios" ? 30 : 20,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerLabel: { fontSize: 12, color: "#6B7280", marginBottom: 4 },
  footerPrice: { fontSize: 20, fontWeight: "900", color: "#3A9E3F" },
  btnCheckout: {
    backgroundColor: "#3A9E3F",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    minWidth: 150,
    alignItems: "center",
  },
  btnCheckoutText: { color: "white", fontWeight: "bold", fontSize: 15 },

  // === STYLE HEADER WEBVIEW ===
  modalWebHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop:
      Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 20 : 50,
    paddingBottom: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  modalWebTitle: { fontSize: 16, fontWeight: "bold", color: "#111827" },
  modalWebClose: { fontSize: 14, color: "#DC2626", fontWeight: "bold" },
});
