import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
    Image,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

export default function TicketScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const isPaid = params.status === "PAID";
  const isDp = params.status === "DP PAID";
  const statusColor = isPaid ? "#16A34A" : isDp ? "#CA8A04" : "#DC2626";

  const validationUrl = `https://gondola-overreach-equation.ngrok-free.dev/validate/${params.invoice}`;
  const qrCodeImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(validationUrl)}`;

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        translucent
        backgroundColor="transparent"
      />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>E-Tiket</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.ticketCard}>
          <View style={styles.ticketHeader}>
            <Text style={styles.brandName}>PulseGo</Text>
            <Text style={styles.brandTagline}>
              Bukti Booking Lapangan Resmi
            </Text>
          </View>

          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Kode Booking:</Text>
              <Text style={styles.infoValueBold}>{params.invoice}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Tanggal Main:</Text>
              <Text style={styles.infoValueBold}>{params.play_date}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Lapangan:</Text>
              <Text style={styles.infoValueBold}>{params.field_name}</Text>
            </View>
          </View>

          <View style={styles.timeSection}>
            <Text style={styles.timeLabel}>Jam Bermain:</Text>
            <View style={styles.timeBadge}>
              <Ionicons name="time-outline" size={16} color="#374151" />
              <Text style={styles.timeText}>{params.time}</Text>
            </View>
          </View>

          <View style={styles.paymentBox}>
            <View
              style={[
                styles.infoRow,
                {
                  borderBottomWidth: 1,
                  borderBottomColor: "#E5E7EB",
                  paddingBottom: 8,
                  marginBottom: 8,
                },
              ]}
            >
              <Text style={styles.infoLabel}>Status Pembayaran:</Text>
              <Text style={[styles.infoValueBold, { color: statusColor }]}>
                {params.status}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Total Keseluruhan:</Text>
              <Text style={styles.infoValueBold}>Rp {params.total_price}</Text>
            </View>

            {isDp ? (
              <View>
                <View style={[styles.infoRow, { marginTop: 4 }]}>
                  <Text style={styles.infoLabel}>Telah Dibayar:</Text>
                  <Text style={[styles.infoValueBold, { color: "#16A34A" }]}>
                    Rp {params.paid_amount}
                  </Text>
                </View>
                <View style={[styles.infoRow, styles.dashedTop]}>
                  <Text
                    style={[
                      styles.infoLabel,
                      { color: "#DC2626", fontWeight: "bold" },
                    ]}
                  >
                    Sisa Tagihan:
                  </Text>
                  <Text style={[styles.infoValueBold, { color: "#DC2626" }]}>
                    Rp {params.remaining_amount}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={[styles.infoRow, styles.dashedTop]}>
                <Text
                  style={[
                    styles.infoLabel,
                    { color: "#16A34A", fontWeight: "bold" },
                  ]}
                >
                  Lunas Dibayar:
                </Text>
                <Text style={[styles.infoValueBold, { color: "#16A34A" }]}>
                  Rp {params.paid_amount}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.qrSection}>
            <Text style={styles.qrText}>Scan QR untuk validasi pesanan:</Text>
            <View style={styles.qrWrapper}>
              <Image source={{ uri: qrCodeImageUrl }} style={styles.qrImage} />
            </View>
          </View>
        </View>
      </ScrollView>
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
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#111827" },
  scrollContent: { padding: 20, paddingBottom: 40 },
  ticketCard: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 24,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  ticketHeader: { alignItems: "center", marginBottom: 24 },
  brandName: {
    fontSize: 28,
    fontWeight: "900",
    color: "#1E6B2A",
    letterSpacing: -0.5,
  },
  brandTagline: { fontSize: 12, color: "#6B7280", marginTop: 2 },
  infoSection: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#E5E7EB",
    paddingVertical: 16,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  infoLabel: { fontSize: 13, color: "#6B7280" },
  infoValueBold: { fontSize: 13, fontWeight: "bold", color: "#111827" },
  timeSection: { marginBottom: 16 },
  timeLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  timeBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  timeText: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#374151",
    marginLeft: 6,
  },
  paymentBox: {
    backgroundColor: "#F9FAFB",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginBottom: 24,
  },
  dashedTop: {
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderColor: "#D1D5DB",
    paddingTop: 10,
    marginTop: 6,
  },
  qrSection: { alignItems: "center" },
  qrText: { fontSize: 12, color: "#6B7280", marginBottom: 12 },
  qrWrapper: {
    padding: 10,
    backgroundColor: "white",
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#E5E7EB",
  },
  qrImage: { width: 150, height: 150 },
});
