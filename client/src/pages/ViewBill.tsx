import { tr } from "../prefs";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useReactToPrint } from "react-to-print";
import html2canvas from "html2canvas"; // npm install html2canvas
import useBillStore from "../store/billStore";
import type { BillFormData, BillStatus } from "../types/bill.types";
import { storeProfileService } from "../services/storeProfile.service";
import { formatNepaliNumber } from "../utils/numberFormat";

// ─── Store constants ────────────────────────────────────────────────────────
const DEFAULT_STORE = {
  storeName: "न्यु सप्तरी किराना पसल",
  address: "कोटेश्वर-३२, काठमाडौं",
  phone: "९८७८११४८६०",
  pan: "६०७६९१३६४",
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const STATUS_BADGE: Record<BillStatus, string> = {
  CONFIRMED: "bg-green-100 text-green-700",
  DRAFT:     "bg-yellow-100 text-yellow-700",
  CANCELLED: "bg-red-100 text-red-600",
};

// Consistent td/th border style
const TD = (extra?: React.CSSProperties): React.CSSProperties => ({
  border:  "1px solid #222",
  padding: "3px 5px",
  ...extra,
});

// ─── Component ──────────────────────────────────────────────────────────────
export default function ViewBill() {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentBill, loading, error, fetchBillById, clearCurrentBill } =
    useBillStore();
  const { updateBill } = useBillStore();

  /**
   * TWO refs:
   *   printRef → wraps the full bill + payment section (react-to-print)
   *   billRef  → wraps the clean bill ONLY, hidden off-screen (html2canvas → WhatsApp)
   */
  const printRef = useRef<HTMLDivElement>(null);
  const billRef  = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: printRef });

  const [givenAmount, setGivenAmount] = useState<string>("");
  const [savingPayment, setSavingPayment] = useState(false);
  const [sharing,     setSharing]     = useState(false);
  const [storeInfo,   setStoreInfo]   = useState(DEFAULT_STORE);

  useEffect(() => {
    if (id) fetchBillById(Number(id));
    return () => clearCurrentBill();
  }, [id]);

  useEffect(() => {
    if (currentBill) {
      setGivenAmount(String(currentBill.paidAmount ?? 0));
    }
  }, [currentBill]);

  useEffect(() => {
    const loadStoreProfile = async () => {
      try {
        const profile = await storeProfileService.getMine();
        if (!profile) return;

        setStoreInfo({
          storeName: profile.storeName || DEFAULT_STORE.storeName,
          address: profile.address || DEFAULT_STORE.address,
          phone: profile.phone || DEFAULT_STORE.phone,
          pan: profile.pan || DEFAULT_STORE.pan,
        });
      } catch {
        // fallback to defaults silently
      }
    };

    loadStoreProfile();
  }, []);

  // ── Capture only the clean bill (billRef) ─────────────────────────────────
  const captureBill = async (): Promise<Blob | null> => {
    if (!billRef.current) return null;
    setSharing(true);
    try {
      const el     = billRef.current;
      const canvas = await html2canvas(el, {
        scale:           3,           // 3× for crisp mobile display
        useCORS:         true,
        backgroundColor: "#ffffff",
        logging:         false,
        width:           el.offsetWidth,
        height:          el.offsetHeight,
        windowWidth:     el.offsetWidth,
        windowHeight:    el.offsetHeight,
      });
      return await new Promise<Blob | null>((res) =>
        canvas.toBlob(res, "image/png")
      );
    } finally {
      setSharing(false);
    }
  };

  // ── WhatsApp share ────────────────────────────────────────────────────────
  const handleWhatsApp = async () => {
    const blob = await captureBill();
    if (!blob) return;

    const fileName = `bill-${currentBill?.billNumber ?? id}.png`;
    const file     = new File([blob], fileName, { type: "image/png" });

    const caption =
      `🧾 बिल नं. ${currentBill?.billNumber}\n` +
      `🏪 ${storeInfo.storeName}\n` +
      `📍 ${storeInfo.address}\n` +
      `📞 ${storeInfo.phone}\n` +
      `💰 कुल रकम: Rs. ${formatNepaliNumber(Number(currentBill?.totalAmount), {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;

    // Path 1 — mobile: native share sheet sends the image file directly
    if (
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          files: [file],
          title: `बिल #${currentBill?.billNumber} — ${storeInfo.storeName}`,
          text:  caption,
        });
        return;
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        // other error → desktop fallback
      }
    }

    // Path 2 — desktop: download image then open WhatsApp Web
    const url    = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href     = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
    window.open(
      `https://web.whatsapp.com/send?text=${encodeURIComponent(caption)}`,
      "_blank"
    );
  };

  // ── Guards ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center py-32 text-gray-400 text-sm">
        Loading bill…
      </div>
    );
  }

  if (error || !currentBill) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-red-500 text-sm">{error ?? "Bill not found"}</p>
        <button
          onClick={() => navigate("/admin/bills")}
          className="text-blue-600 text-sm hover:underline"
        >
          ← Back to History
        </button>
      </div>
    );
  }

  const bill        = currentBill;
  const paidAmount  = Math.max(0, Number(givenAmount) || 0);
  const remaining   = Math.max(0, Number(bill.totalAmount) - paidAmount);
  const TOTAL_ROWS  = 18;
  const fillerCount = Math.max(0, TOTAL_ROWS - (bill.items?.length ?? 0));

  const persistPaidAmount = async () => {
    const normalizedPaid = Number(Math.min(paidAmount, Number(bill.totalAmount)).toFixed(2));
    const alreadySaved = Number(bill.paidAmount ?? 0).toFixed(2) === normalizedPaid.toFixed(2);
    if (alreadySaved) return;

    const payload: BillFormData = {
      customerName: bill.customerName,
      customerAddress: bill.customerAddress ?? "",
      customerPAN: bill.customerPAN ?? "",
      saleDate: bill.saleDate.split("T")[0],
      paidAmount: normalizedPaid,
      note: bill.note ?? "",
      status: bill.status,
      items: (bill.items ?? []).map((item) => ({
        id: item.id,
        serialNo: item.serialNo,
        productId: item.productId ?? null,
        description: item.description,
        quantity: item.quantity,
        unit: item.unit,
        rate: item.rate,
        amount: Number(item.amount),
      })),
    };

    setSavingPayment(true);
    await updateBill(bill.id, payload);
    setSavingPayment(false);
  };

  const renderPaymentSummary = (showInput: boolean) => (
    <div
      style={{
        marginTop:       "12px",
        border:          "1px solid #ddd",
        borderRadius:    "4px",
        padding:         "8px 10px",
        backgroundColor: "#fafafa",
        fontSize:        "10px",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
        <span>कुल रकम (Total):</span>
        <strong>
          Rs. {formatNepaliNumber(Number(bill.totalAmount), {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </strong>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
        <span>भुक्तानी रकम (Paid) Rs:</span>
        {showInput ? (
          <input
            type="number"
            min="0"
            step="0.01"
            value={givenAmount}
            onChange={(e) => setGivenAmount(e.target.value)}
            onBlur={persistPaidAmount}
            className="print:hidden"
            style={{
              width:        "90px",
              border:       "1px solid #aaa",
              padding:      "2px 6px",
              textAlign:    "right",
              fontSize:     "10px",
              borderRadius: "3px",
            }}
          />
        ) : (
          <span>
            Rs. {formatNepaliNumber(paidAmount, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
        )}
        {showInput && (
          <span className="hidden print:inline">
            Rs. {formatNepaliNumber(paidAmount, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
        )}
      </div>

      {remaining > 0 ? (
        <div style={{ display: "flex", justifyContent: "space-between", color: "#b91c1c", fontWeight: "bold" }}>
          <span>बाँकी रकम (Remaining):</span>
          <span>
            Rs. {formatNepaliNumber(remaining, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
        </div>
      ) : (
        <div style={{ color: "#166534", fontWeight: "bold" }}>
          ✓ भुक्तानी पूर्ण (Complete Payment)
        </div>
      )}

      {showInput && (
        <div style={{ marginTop: "6px", textAlign: "right", color: "#6b7280", fontSize: "9px" }}>
          {savingPayment ? "Saving paid amount..." : "Paid amount auto-saves on field blur"}
        </div>
      )}
    </div>
  );

  // ── Shared bill markup (used in both the hidden capture div and the visible div)
  const renderBillBody = () => (
    <>
      {/* HEADER */}
      <div style={{ textAlign: "center", borderBottom: "2px solid #111", paddingBottom: "6px", marginBottom: "6px" }}>
        <h1 style={{ fontSize: "22px", fontWeight: "bold", margin: 0, lineHeight: 1.2, fontFamily: "sans-serif" }}>
          {storeInfo.storeName}
        </h1>
        <p style={{ fontSize: "10px", margin: "3px 0 0" }}>
          {storeInfo.address} &nbsp;|&nbsp; मो. {storeInfo.phone}
        </p>
        <p style={{ fontSize: "10px", margin: "2px 0 0" }}>
          विक्रेताको पान नं. <strong>{storeInfo.pan}</strong>
        </p>
      </div>

      {/* Date + Bill No */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "5px", fontSize: "10px" }}>
        <span>
          मिति:{" "}
          <span style={{ borderBottom: "1px dotted #666", display: "inline-block", minWidth: "90px" }}>
            {new Date(bill.saleDate).toLocaleDateString("ne-NP")}
          </span>
        </span>
        <span style={{ color: "#b91c1c", fontWeight: "bold", fontSize: "13px", fontFamily: "sans-serif" }}>
          बिल नं.: {bill.billNumber}
        </span>
      </div>

      {/* Customer name */}
      <div style={{ fontSize: "10px", marginBottom: "3px" }}>
        श्री{" "}
        <span style={{ borderBottom: "1px dotted #666", display: "inline-block", minWidth: "200px", marginLeft: "4px" }}>
          {bill.customerName}
        </span>
      </div>

      {/* Address */}
      <div style={{ fontSize: "10px", marginBottom: "3px" }}>
        ठेगाना{" "}
        <span style={{ borderBottom: "1px dotted #666", display: "inline-block", minWidth: "190px", marginLeft: "4px" }}>
          {bill.customerAddress ?? ""}
        </span>
      </div>

      {/* Buyer PAN */}
      <div style={{ fontSize: "10px", marginBottom: "8px", display: "flex", alignItems: "center", gap: "3px" }}>
        <span>क्रेताको पान नं.:</span>
        {Array.from({ length: 9 }).map((_, i) => (
          <span
            key={i}
            style={{
              display:    "inline-flex",
              border:     "1px solid #555",
              width:      "16px",
              height:     "16px",
              marginTop:  "4px",
              alignItems: "center",
              justifyContent: "center",
              textAlign:  "center",
              lineHeight: "1",
              fontSize:   "8px",
              // transform:  "translateY(-3px)",
              overflow:   "hidden",
              boxSizing:  "border-box",
            }}
          >
            {bill.customerPAN?.[i] ?? ""}
          </span>
        ))}
      </div>

      {/* Items table */}
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10px" }}>
        <thead>
          <tr style={{ backgroundColor: "#f0f0f0" }}>
            {(["सि.नं.", "विवरण", "परिमाण", "दर", "रकम"] as const).map((h, i) => (
              <th
                key={h}
                style={TD({
                  textAlign:  i === 1 ? "center" : i >= 3 ? "right" : "center",
                  fontWeight: "bold",
                  width:      ["7%", "38%", "18%", "17%", "20%"][i],
                })}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bill.items?.map((item) => (
            <tr key={item.id}>
              <td style={TD({ textAlign: "center" })}>{item.serialNo}</td>
              <td style={TD({ textAlign: "left"   })}>{item.description}</td>
              <td style={TD({ textAlign: "center" })}>{item.quantity} {item.unit}</td>
              <td style={TD({ textAlign: "right"  })}>{Number(item.rate).toFixed(2)}</td>
              <td style={TD({ textAlign: "right"  })}>{Number(item.amount).toFixed(2)}</td>
            </tr>
          ))}

          {/* Filler rows up to 18 */}
          {Array.from({ length: fillerCount }).map((_, i) => (
            <tr key={`filler-${i}`}>
              {[0, 1, 2, 3, 4].map((j) => (
                <td key={j} style={TD({ height: "18px" })} />
              ))}
            </tr>
          ))}

          {/* Total */}
          <tr>
            <td colSpan={4} style={TD({ textAlign: "right", fontWeight: "bold" })}>जम्मा</td>
            <td            style={TD({ textAlign: "right", fontWeight: "bold" })}>
              {Number(bill.totalAmount).toFixed(2)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Amount in words */}
      <p style={{ fontSize: "10px", margin: "6px 0 0", borderTop: "1px dotted #aaa", paddingTop: "4px" }}>
        अक्षरेपी: <em>{bill.amountInWords}</em>
      </p>

      {/* Footer */}
      <div style={{ marginTop: "10px", borderTop: "1px solid #222", paddingTop: "6px" }}>
        <p style={{ fontSize: "9px", margin: "2px 0" }}>– विक्री भएको सामान फिर्ता हुने छैन ।</p>
        <p style={{ fontSize: "9px", margin: "2px 0" }}>– भूलचूक लिने दिने ।</p>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "16px" }}>
          <div style={{ textAlign: "center", fontSize: "10px" }}>
            <div style={{ borderBottom: "1px solid #222", width: "100px", marginBottom: "3px" }} />
            विक्रेताको सही
          </div>
        </div>
      </div>
    </>
  );

  // Shared wrapper style for the bill paper
  const billPaperStyle: React.CSSProperties = {
    width:           "380px",
    padding:         "14px 16px",
    fontFamily:      "'Noto Serif Devanagari', 'Mangal', serif",
    fontSize:        "11px",
    backgroundColor: "#ffffff",
    color:           "#111",
    boxSizing:       "border-box",
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 p-4 sm:p-6 md:space-y-6">

      {/* ── Toolbar ── */}
      <div className="print:hidden flex flex-wrap gap-2">
        <button
          onClick={() => navigate("/admin/bills")}
          className="px-4 py-2 text-sm bg-gray-100 text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-200 transition"
        >
          ← Back
        </button>
        <button
          onClick={() => navigate(`/admin/bills/${bill.id}/edit`)}
          className="px-4 py-2 text-sm bg-amber-50 text-amber-700 border border-amber-200 rounded-lg hover:bg-amber-100 transition"
        >
          ✏️ Edit
        </button>
        <button
          onClick={() => handlePrint()}
          className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          🖨️ Print / PDF
        </button>

        {/* WhatsApp — captures the clean hidden bill, NOT the full page */}
        <button
          onClick={handleWhatsApp}
          disabled={sharing}
          className="px-4 py-2 text-sm bg-green-500 text-white rounded-lg hover:bg-green-600 transition disabled:opacity-60 flex items-center gap-2"
        >
          {sharing ? (
            <span>⏳ Sharing…</span>
          ) : (
            <>
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              {tr("Share on WhatsApp")}
            </>
          )}
        </button>
      </div>

      {/* ── Status badge ── */}
      <div className="print:hidden flex flex-wrap items-center gap-2">
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_BADGE[bill.status]}`}>
          {bill.status}
        </span>
        <span className="text-sm text-gray-400">Created by {bill.createdBy?.name}</span>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          HIDDEN bill — captured by html2canvas for WhatsApp image.
          Includes bill body + payment summary (total, paid, remaining/status).
          Fixed 380px width guarantees consistent capture dimensions.
      ══════════════════════════════════════════════════════════════════════ */}
      <div
        aria-hidden="true"
        style={{ position: "fixed", top: "-9999px", left: "-9999px", zIndex: -1 }}
      >
        <div ref={billRef} style={billPaperStyle}>
          {renderBillBody()}
          {renderPaymentSummary(false)}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          VISIBLE bill + payment section — shown on screen & used by print.
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="print:bg-transparent rounded-xl border bg-white p-3 print:border-0 print:p-0">
        <div className="overflow-x-auto">
          <div ref={printRef} className="bg-white">
            <div style={{ ...billPaperStyle, margin: "0 auto", border: "1px solid #ccc" }}>

              {renderBillBody()}

              {/* ── Payment helper (visible on screen & print) ── */}
              {renderPaymentSummary(true)}

            </div>
          </div>
        </div>
      </div>

    </div>
  );
}