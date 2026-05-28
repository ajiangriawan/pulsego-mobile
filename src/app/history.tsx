import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import BottomNav from "../components/BottomNav";

export default function HistoryScreen() {
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("aktif");

  // === STATE UNTUK WEBVIEW PEMBAYARAN ===
  const [showPaymentWeb, setShowPaymentWeb] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState(null);

  // === STATE BARU: MODAL PEMBATALAN ===
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  // State Form Input Refund
  const [refundBank, setRefundBank] = useState("");
  const [refundAccount, setRefundAccount] = useState("");
  const [refundName, setRefundName] = useState("");
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const token = await SecureStore.getItemAsync("userToken");
      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        `https://gondola-overreach-equation.ngrok-free.dev/api/history`,
        {
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        },
      );

      const result = await response.json();
      if (result.success) {
        setOrders(result.data);
      } else {
        await SecureStore.deleteItemAsync("userToken");
        router.replace("/login");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Gagal mengambil data riwayat pesanan.");
    } finally {
      setLoading(false);
    }
  };

  const handlePayRemaining = async (orderId) => {
    setActionLoading(true);
    try {
      const token = await SecureStore.getItemAsync("userToken");
      const response = await fetch(
        `https://gondola-overreach-equation.ngrok-free.dev/api/history/${orderId}/pay-remaining`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        },
      );

      const result = await response.json();
      if (result.success) {
        setPaymentUrl(result.payment_url);
        setShowPaymentWeb(true);
      } else {
        Alert.alert("Gagal", result.message);
      }
    } catch (error) {
      Alert.alert("Error", "Gagal menghubungi server untuk pelunasan.");
    } finally {
      setActionLoading(false);
    }
  };

  // === PROSES HITUNG ESTIMASI DAN BUKA MODAL CANCEL ===
  const openCancelModal = (order) => {
    setSelectedOrder(order);
    setRefundBank("");
    setRefundAccount("");
    setRefundName("");
    setFormErrors({});
    setShowCancelModal(true);
  };

  // === PROSES HITUNG DANA REFUND SECARA REALTIME DI HP ===
  const getCancelCalculation = (order) => {
    if (!order) return { dpAmount: 0, expectedRefund: 0 };

    // Tarik persentase DP dari data backend atau default 50
    const dpPercent = order.min_dp_percent || 50;
    const dpAmount = order.raw_total_price * (dpPercent / 100);

    let expectedRefund = 0;
    // Sesuai logika backend HomeController@cancelBooking:
    // Jika status PAID dan nominal yang dibayar di atas nilai hangus DP
    if (order.status === "PAID" && order.raw_paid_amount > dpAmount) {
      expectedRefund = order.raw_paid_amount - dpAmount;
    }

    return { dpAmount, expectedRefund };
  };

  // === ACTION API: SUBMIT PEMBATALAN PESANAN ===
  const handleCancelBooking = async () => {
    if (!selectedOrder) return;

    const { expectedRefund } = getCancelCalculation(selectedOrder);

    // Validasi Client Side Form Refund jika ada uang kembali
    if (expectedRefund > 0) {
      let errors = {};
      if (!refundBank.trim()) errors.refundBank = "Nama Bank wajib diisi";
      if (!refundAccount.trim())
        errors.refundAccount = "Nomor Rekening wajib diisi";
      if (!refundName.trim()) errors.refundName = "Atas Nama wajib diisi";

      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }
    }

    setActionLoading(true);
    try {
      const token = await SecureStore.getItemAsync("userToken");
      const response = await fetch(
        `https://gondola-overreach-equation.ngrok-free.dev/api/history/${selectedOrder.id}/cancel`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
          body: JSON.stringify({
            refund_bank: refundBank,
            refund_account: refundAccount,
            refund_name: refundName,
          }),
        },
      );

      const result = await response.json();
      if (result.success) {
        Alert.alert("Berhasil", result.message);
        setShowCancelModal(false);
        fetchHistory(); // Refresh list data
      } else {
        Alert.alert("Gagal Membatalkan", result.message);
      }
    } catch (error) {
      Alert.alert("Error", "Gagal terhubung ke server.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleClosePayment = () => {
    setShowPaymentWeb(false);
    setPaymentUrl(null);
    fetchHistory();
  };

  const handleNavChange = (navState) => {
    const url = navState.url;
    if (
      url.includes("transaction_status=settlement") ||
      url.includes("transaction_status=pending")
    ) {
      handleClosePayment();
    }
  };

  const filteredOrders = orders.filter((order) => {
    if (activeTab === "aktif") {
      return ["PENDING", "DP PAID"].includes(order.status);
    }
    return ["PAID", "CANCELLED", "EXPIRED"].includes(order.status);
  });

  const { dpAmount, expectedRefund } = getCancelCalculation(selectedOrder);

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        translucent
        backgroundColor="transparent"
      />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Riwayat Booking</Text>
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[
              styles.tabBtn,
              activeTab === "aktif" ? styles.tabBtnActive : null,
            ]}
            onPress={() => setActiveTab("aktif")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "aktif" ? styles.tabTextActive : null,
              ]}
            >
              Berjalan
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tabBtn,
              activeTab === "selesai" ? styles.tabBtnActive : null,
            ]}
            onPress={() => setActiveTab("selesai")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "selesai" ? styles.tabTextActive : null,
              ]}
            >
              Selesai & Batal
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
      >
        {loading ? (
          <ActivityIndicator
            size="large"
            color="#3A9E3F"
            style={{ marginTop: 40 }}
          />
        ) : filteredOrders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={{ fontSize: 60, marginBottom: 16 }}>🏟️</Text>
            <Text
              style={{ fontSize: 18, fontWeight: "bold", color: "#374151" }}
            >
              Belum Ada Booking
            </Text>
            <Text style={styles.emptyText}>
              Yuk, mulai booking lapangan favoritmu sekarang!
            </Text>
            <TouchableOpacity
              style={styles.btnExplore}
              onPress={() => router.push("/explore")}
            >
              <Text style={styles.btnExploreText}>Cari Lapangan</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredOrders.map((order) => (
            <View key={order.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View>
                  <Text
                    style={{
                      fontSize: 10,
                      color: "#9CA3AF",
                      fontWeight: "bold",
                    }}
                  >
                    KODE BOOKING
                  </Text>
                  <Text style={styles.invoiceText}>{order.invoice}</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: order.status_bg },
                  ]}
                >
                  <Text
                    style={[styles.statusText, { color: order.status_color }]}
                  >
                    {order.status}
                  </Text>
                </View>
              </View>

              <View style={styles.cardBody}>
                <Image
                  source={{ uri: order.image_url }}
                  style={styles.cardImage}
                />
                <View style={styles.cardInfo}>
                  <Text style={styles.fieldName}>{order.field_name}</Text>
                  <Text style={styles.fieldType}>📌 {order.type}</Text>
                  <View style={styles.scheduleBox}>
                    <Ionicons
                      name="calendar-outline"
                      size={14}
                      color="#4B5563"
                    />
                    <Text style={styles.scheduleText}>{order.play_date}</Text>
                  </View>
                  <View style={styles.scheduleBox}>
                    <Ionicons name="time-outline" size={14} color="#4B5563" />
                    <Text style={styles.scheduleText}>{order.time}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.paymentSummary}>
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>Total Biaya</Text>
                  <Text style={styles.paymentValue}>
                    Rp {order.total_price}
                  </Text>
                </View>
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>Telah Dibayar</Text>
                  <Text style={[styles.paymentValue, { color: "#16A34A" }]}>
                    Rp {order.paid_amount}
                  </Text>
                </View>
                {order.is_need_repayment ? (
                  <View style={[styles.paymentRow, styles.borderTopDash]}>
                    <Text
                      style={[
                        styles.paymentLabel,
                        { color: "#DC2626", fontWeight: "bold" },
                      ]}
                    >
                      Sisa Tagihan
                    </Text>
                    <Text style={[styles.paymentValue, { color: "#DC2626" }]}>
                      Rp {order.remaining_amount}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.cardFooter}>
                <View style={styles.actionButtonContainer}>
                  {order.status === "PENDING" ? (
                    <TouchableOpacity
                      style={[styles.btnAction, { backgroundColor: "#3A9E3F" }]}
                      onPress={() => {
                        setPaymentUrl(order.payment_url);
                        setShowPaymentWeb(true);
                      }}
                    >
                      <Ionicons name="wallet-outline" size={16} color="white" />
                      <Text style={styles.btnActionText}>
                        Selesaikan Pembayaran
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  {order.is_need_repayment ? (
                    <TouchableOpacity
                      style={[styles.btnAction, { backgroundColor: "#DC2626" }]}
                      onPress={() => handlePayRemaining(order.id)}
                      disabled={actionLoading}
                    >
                      {actionLoading ? (
                        <ActivityIndicator color="white" size="small" />
                      ) : (
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          {/* Hapus tanda kutip setelah angka 16 di bawah ini */}
                          <Ionicons
                            name="cash-outline"
                            size={16}
                            color="white"
                          />
                          <Text style={styles.btnActionText}>
                            Lunasi Sisa Tagihan
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  ) : null}

                  {order.status === "PAID" ||
                  (order.status === "DP PAID" && !order.is_need_repayment) ? (
                    <TouchableOpacity
                      style={styles.btnDetail}
                      onPress={() =>
                        router.push({
                          pathname: "/ticket",
                          params: { ...order },
                        })
                      }
                    >
                      <Ionicons
                        name="ticket-outline"
                        size={16}
                        color="#047857"
                        style={{ marginRight: 6 }}
                      />
                      <Text style={styles.btnDetailText}>Lihat E-Tiket</Text>
                    </TouchableOpacity>
                  ) : null}

                  {/* === TOMBOL BATALKAN (MOBILE INTEGRATION) === */}
                  {order.is_cancellable ? (
                    <TouchableOpacity
                      style={styles.btnCancelOutline}
                      onPress={() => openCancelModal(order)}
                    >
                      <Ionicons
                        name="close-circle-outline"
                        size={16}
                        color="#DC2626"
                      />
                      <Text style={styles.btnCancelOutlineText}>Batalkan</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <BottomNav activeRoute="history" />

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
                style={styles.absoluteLoader}
              />
            )}
          />
        ) : null}
      </Modal>

      {/* ==========================================
          MODAL POPUP POP-UP PEMBATALAN (CANCEL DI MOBILE)
          ========================================== */}
      <Modal
        visible={showCancelModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowCancelModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCancelContainer}>
            {/* Header Modal */}
            <View style={styles.modalCancelHeader}>
              <View style={styles.iconAlertBg}>
                <Ionicons name="warning-outline" size={24} color="#DC2626" />
              </View>
              <View>
                <Text style={styles.modalCancelTitle}>Batalkan Booking</Text>
                <Text style={styles.modalCancelSubtitle}>
                  Tindakan ini tidak dapat diubah
                </Text>
              </View>
            </View>

            {/* Body Modal Detail Dana */}
            <View style={{ padding: 20 }}>
              <View style={styles.rowInfo}>
                <Text style={styles.textLabel}>Uang DP (Hangus):</Text>
                <Text style={[styles.textValue, { color: "#DC2626" }]}>
                  Rp {dpAmount.toLocaleString("id-ID")}
                </Text>
              </View>
              <View style={[styles.rowInfo, styles.borderTopLine]}>
                <Text
                  style={[
                    styles.textLabel,
                    { fontWeight: "bold", color: "#111827" },
                  ]}
                >
                  Estimasi Refund:
                </Text>
                <Text
                  style={[styles.textValue, { color: "#16A34A", fontSize: 15 }]}
                >
                  Rp {expectedRefund.toLocaleString("id-ID")}
                </Text>
              </View>

              {/* Form Input Rekening Jika ada dana refund */}
              {expectedRefund > 0 ? (
                <View style={styles.refundFormBg}>
                  <Text style={styles.refundFormAlertText}>
                    Silakan isi detail rekening Anda untuk proses pengembalian
                    sisa dana. Dana akan dikirim maksimal 2x24 jam kerja.
                  </Text>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>
                      NAMA BANK (MISAL: BCA, MANDIRI)
                    </Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Contoh: BCA"
                      value={refundBank}
                      onChangeText={(text) => {
                        setRefundBank(text);
                        if (formErrors.refundBank)
                          setFormErrors({ ...formErrors, refundBank: null });
                      }}
                    />
                    {formErrors.refundBank && (
                      <Text style={styles.errorText}>
                        {formErrors.refundBank}
                      </Text>
                    )}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>NOMOR REKENING</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Contoh: 801234567"
                      keyboardType="numeric"
                      value={refundAccount}
                      onChangeText={(text) => {
                        setRefundAccount(text);
                        if (formErrors.refundAccount)
                          setFormErrors({ ...formErrors, refundAccount: null });
                      }}
                    />
                    {formErrors.refundAccount && (
                      <Text style={styles.errorText}>
                        {formErrors.refundAccount}
                      </Text>
                    )}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>ATAS NAMA REKENING</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Contoh: John Doe"
                      value={refundName}
                      onChangeText={(text) => {
                        setRefundName(text);
                        if (formErrors.refundName)
                          setFormErrors({ ...formErrors, refundName: null });
                      }}
                    />
                    {formErrors.refundName && (
                      <Text style={styles.errorText}>
                        {formErrors.refundName}
                      </Text>
                    )}
                  </View>
                </View>
              ) : (
                <View style={styles.noRefundAlertBg}>
                  <Text style={styles.noRefundAlertText}>
                    Anda baru melakukan pembayaran DP. Seluruh dana yang masuk
                    (DP) akan hangus sesuai dengan kebijakan pembatalan
                    olahraga.
                  </Text>
                </View>
              )}
            </View>

            {/* Footer Tombol Modal */}
            <View style={styles.modalCancelFooter}>
              <TouchableOpacity
                style={styles.btnModalBack}
                onPress={() => setShowCancelModal(false)}
                disabled={actionLoading}
              >
                <Text style={styles.btnModalBackText}>Kembali</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnModalConfirm}
                onPress={handleCancelBooking}
                disabled={actionLoading}
              >
                {actionLoading ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.btnModalConfirmText}>Ya, Batalkan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  header: {
    backgroundColor: "white",
    paddingTop:
      Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 20 : 60,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  tabContainer: { flexDirection: "row", paddingHorizontal: 20 },
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabBtnActive: { borderBottomColor: "#3A9E3F" },
  tabText: { fontSize: 14, color: "#6B7280", fontWeight: "600" },
  tabTextActive: { color: "#3A9E3F", fontWeight: "bold" },
  listContainer: { padding: 20, paddingBottom: 120 },
  emptyContainer: {
    alignItems: "center",
    marginTop: 60,
    backgroundColor: "white",
    padding: 30,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  emptyText: {
    marginTop: 8,
    color: "#6B7280",
    fontSize: 14,
    marginBottom: 24,
    textAlign: "center",
  },
  btnExplore: {
    backgroundColor: "#3A9E3F",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    width: "100%",
    alignItems: "center",
  },
  btnExploreText: { color: "white", fontWeight: "bold", fontSize: 14 },
  card: {
    backgroundColor: "white",
    borderRadius: 16,
    marginBottom: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  invoiceText: {
    fontSize: 14,
    color: "#111827",
    fontWeight: "bold",
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  statusText: { fontSize: 10, fontWeight: "bold" },
  cardBody: { flexDirection: "row", gap: 16, padding: 16 },
  cardImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
  },
  cardInfo: { flex: 1 },
  fieldName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 2,
  },
  fieldType: { fontSize: 12, color: "#6B7280", marginBottom: 8 },
  scheduleBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  scheduleText: { fontSize: 12, color: "#4B5563", fontWeight: "500" },
  paymentSummary: {
    backgroundColor: "#F9FAFB",
    marginHorizontal: 16,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  paymentRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  paymentLabel: { fontSize: 12, color: "#6B7280" },
  paymentValue: { fontSize: 12, fontWeight: "bold", color: "#111827" },
  borderTopDash: {
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    paddingTop: 8,
    marginTop: 4,
    borderStyle: "dashed",
  },
  cardFooter: { padding: 16, paddingTop: 0 },
  actionButtonContainer: { flexDirection: "column", gap: 8 },
  btnAction: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  btnActionText: { color: "white", fontWeight: "bold", fontSize: 13 },
  btnDetail: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ECFDF5",
    borderColor: "#D1FAE5",
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: 12,
  },
  btnDetailText: { color: "#047857", fontSize: 13, fontWeight: "bold" },

  btnCancelOutline: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    borderColor: "#FCA5A5",
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
    backgroundColor: "white",
  },
  btnCancelOutlineText: { color: "#DC2626", fontSize: 13, fontWeight: "bold" },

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
  absoluteLoader: {
    position: "absolute",
    top: "50%",
    left: "50%",
    marginLeft: -18,
    marginTop: -18,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCancelContainer: {
    backgroundColor: "white",
    borderRadius: 20,
    width: "100%",
    maxWidth: 400,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  modalCancelHeader: {
    backgroundColor: "#FEF2F2",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#FEE2E2",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconAlertBg: { backgroundColor: "#FEE2E2", padding: 8, borderRadius: 99 },
  modalCancelTitle: { fontSize: 18, fontWeight: "bold", color: "#991B1B" },
  modalCancelSubtitle: {
    fontSize: 12,
    color: "#EF4444",
    fontWeight: "600",
    marginTop: 1,
  },
  rowInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 4,
  },
  textLabel: { fontSize: 13, color: "#6B7280" },
  textValue: { fontSize: 13, fontWeight: "bold" },
  borderTopLine: {
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    paddingTop: 8,
    marginTop: 4,
  },
  refundFormBg: {
    backgroundColor: "#EFF6FF",
    borderColor: "#DBEAFE",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  refundFormAlertText: {
    fontSize: 11,
    color: "#1E40AF",
    fontWeight: "500",
    marginBottom: 12,
    lineHeight: 16,
  },
  noRefundAlertBg: {
    backgroundColor: "#FFF7ED",
    borderColor: "#FFEDD5",
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
    marginTop: 12,
  },
  noRefundAlertText: {
    fontSize: 12,
    color: "#C2410C",
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 18,
  },
  inputGroup: { marginBottom: 10 },
  inputLabel: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#6B7280",
    marginBottom: 4,
  },
  textInput: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: "#111827",
  },
  errorText: {
    fontSize: 10,
    color: "#DC2626",
    marginTop: 2,
    fontWeight: "500",
  },
  modalCancelFooter: {
    flexDirection: "row",
    gap: 12,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  btnModalBack: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "white",
  },
  btnModalBackText: { color: "#4B5563", fontWeight: "bold", fontSize: 14 },
  btnModalConfirm: {
    flex: 1,
    backgroundColor: "#DC2626",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  btnModalConfirmText: { color: "white", fontWeight: "bold", fontSize: 14 },
});
