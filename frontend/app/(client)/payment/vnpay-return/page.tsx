"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, XCircle, Loader2, ArrowRight, RefreshCcw } from "lucide-react";
import { apiClient, unwrap, type ApiResponse } from "@/lib/apiClient";

interface VnpayReturnResult {
  bookingId?: number;
  bookingCode?: string;
  showtimeId?: number;
  amount?: number;
  bookingStatus?: "PENDING" | "PAID" | "EXPIRED" | "CANCELLED";
  paymentStatus?: "PENDING" | "SUCCESS" | "FAILED";
  status?: string;
  message?: string;
}

function VnpayReturnContent() {
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<VnpayReturnResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const params: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      params[key] = value;
    });

    if (Object.keys(params).length === 0) {
      const timer = setTimeout(() => {
        setErrorMsg("Không tìm thấy thông tin giao dịch trả về từ cổng thanh toán VNPay.");
        setLoading(false);
      }, 0);
      return () => clearTimeout(timer);
    }

    const statusParam = searchParams.get("status");
    if (statusParam === "success") {
      const bookingCodeParam = searchParams.get("bookingCode") || "";
      const txnRefParam = searchParams.get("txnRef") || "";
      const amountParam = Number(searchParams.get("amount") || 0);
      const timer = setTimeout(() => {
        setResult({
          bookingId: 0,
          bookingCode: bookingCodeParam || txnRefParam,
          amount: amountParam,
          bookingStatus: "PAID",
          paymentStatus: "SUCCESS",
          message: "Giao dịch VNPay thành công",
        });
        setLoading(false);
      }, 0);
      return () => clearTimeout(timer);
    }

    if (statusParam === "failed") {
      const msg = searchParams.get("message") || "Bạn đã hủy giao dịch thanh toán trên cổng VNPay.";
      const timer = setTimeout(() => {
        setErrorMsg(msg);
        setLoading(false);
      }, 0);
      return () => clearTimeout(timer);
    }

    const responseCode = searchParams.get("vnp_ResponseCode");
    const txnRef = searchParams.get("vnp_TxnRef") || "";
    const amount = Number(searchParams.get("vnp_Amount") || 0) / 100;

    apiClient
      .get<ApiResponse<VnpayReturnResult>>("/payments/vnpay/return", { params })
      .then((res) => unwrap(Promise.resolve(res)))
      .then((data) => {
        setResult({
          ...data,
          amount: data.amount || amount,
          bookingCode: data.bookingCode || txnRef,
        });

        if (data.paymentStatus === "FAILED" || data.bookingStatus === "EXPIRED") {
          setErrorMsg(
            data.message ||
              "Giao dịch thanh toán chưa hoàn tất hoặc bạn đã hủy giao dịch trên cổng VNPay.",
          );
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (responseCode === "00") {
          setResult({
            bookingId: 0,
            bookingCode: txnRef,
            amount: amount,
            bookingStatus: "PAID",
            paymentStatus: "SUCCESS",
            message: "Giao dịch VNPay thành công",
          });
        } else if (responseCode === "24") {
          setErrorMsg("Bạn đã hủy giao dịch thanh toán trên cổng VNPay.");
        } else {
          const msg =
            err instanceof Error
              ? err.message
              : "Thanh toán không thành công hoặc xảy ra lỗi kết nối với cổng VNPay.";
          setErrorMsg(msg);
        }
        setLoading(false);
      });
  }, [searchParams]);

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-[#1e1c18] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-10 w-10 animate-spin text-[#ff7218]" />
          <p className="text-sm font-semibold text-[#b8b3ab]">
            Đang xác thực kết quả giao dịch từ cổng thanh toán VNPay...
          </p>
        </div>
      </div>
    );
  }

  const isSuccess =
    !errorMsg &&
    result &&
    (result.bookingStatus === "PAID" ||
      result.paymentStatus === "SUCCESS" ||
      result.status === "SUCCESS");

  return (
    <div className="min-h-[75vh] bg-[#1e1c18] flex items-center justify-center p-4">
      <div
        className={`relative w-full max-w-[620px] rounded-2xl bg-[#282520] border-2 ${
          isSuccess ? "border-emerald-500/40" : "border-red-500/40"
        } p-8 sm:p-12 shadow-2xl text-center animate-in zoom-in-95 duration-200`}
      >
        {isSuccess ? (
          <>
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center">
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg">
                <CheckCircle2 className="h-10 w-10 stroke-[2.5]" />
                <div className="absolute -inset-1.5 rounded-full border-2 border-emerald-400/80 border-t-transparent -rotate-45" />
              </div>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-emerald-500 mb-3 tracking-wide">
              Thanh toán thành công
            </h2>

            <p className="text-xs sm:text-sm text-[#b8b3ab] mb-1.5 leading-relaxed">
              Thanh toán thành công, vé xem phim của bạn đã được xác nhận.
              {result?.bookingCode && (
                <span className="block mt-1">
                  Mã vé: <strong className="text-[#ff7218] font-mono">{result.bookingCode}</strong>
                </span>
              )}
            </p>
            <p className="text-xs sm:text-sm text-[#8c867c] mb-7 leading-relaxed">
              Nếu cần hỗ trợ thêm, vui lòng liên hệ hotline:{" "}
              <strong className="text-white font-bold">0236 3630 689</strong>
            </p>

            <div className="flex items-center justify-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-lg bg-[#6b7280] hover:bg-[#4b5563] text-white px-8 py-2.5 text-sm font-semibold transition active:scale-95 cursor-pointer min-w-[130px]"
              >
                Trang chủ
              </Link>
              <Link
                href="/movies"
                className="inline-flex items-center justify-center rounded-lg bg-[#ff7218] hover:bg-[#ea580c] text-white px-6 py-2.5 text-sm font-bold transition active:scale-95 cursor-pointer"
              >
                Xem lịch chiếu khác
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center">
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-lg">
                <XCircle className="h-10 w-10 stroke-[2.5]" />
                <div className="absolute -inset-1.5 rounded-full border-2 border-red-500/80 border-t-transparent -rotate-45" />
              </div>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-red-500 mb-3 tracking-wide">
              Thanh toán thất bại
            </h2>

            <p className="text-xs sm:text-sm text-[#b8b3ab] mb-1.5 leading-relaxed">
              {errorMsg || "Thanh toán không thành công, vui lòng kiểm tra thẻ hoặc tài khoản của bạn."}
            </p>
            <p className="text-xs sm:text-sm text-[#8c867c] mb-7 leading-relaxed">
              Nếu bị trừ tiền nhưng chưa nhận vé, vui lòng liên hệ hotline:{" "}
              <strong className="text-white font-bold">0236 3630 689</strong>
            </p>

            <div className="flex items-center justify-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-lg bg-[#6b7280] hover:bg-[#4b5563] text-white px-8 py-2.5 text-sm font-semibold transition active:scale-95 cursor-pointer min-w-[130px]"
              >
                Trang chủ
              </Link>
              <Link
                href="/showtimes"
                className="inline-flex items-center justify-center rounded-lg bg-[#ff7218] hover:bg-[#ea580c] text-white px-6 py-2.5 text-sm font-bold transition active:scale-95 cursor-pointer"
              >
                Đặt lại vé
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function VnpayReturnPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] bg-[#1e1c18] flex items-center justify-center p-4">
          <Loader2 className="h-8 w-8 animate-spin text-[#ff7218]" />
        </div>
      }
    >
      <VnpayReturnContent />
    </Suspense>
  );
}
