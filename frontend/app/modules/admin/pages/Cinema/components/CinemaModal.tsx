"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import TextField from "@mui/material/TextField";
import { Building2, MapPin, Phone } from "lucide-react";
import React, { useState } from "react";
import { getErrorMessage } from "@/lib/apiClient";
import {
  cinemaApiService,
  type Cinema,
  type CinemaRequest,
  type CinemaStatus,
  CINEMA_STATUS_LABEL,
} from "@/services/cinemaApi";

interface CinemaModalProps {
  open: boolean;
  cinema: Cinema | "new" | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CinemaModal({ open, cinema, onClose, onSuccess }: CinemaModalProps) {
  const isEdit = cinema !== null && cinema !== "new";
  const existing = isEdit ? cinema : null;

  const [name, setName] = useState(() => existing?.name ?? "");
  const [address, setAddress] = useState(() => existing?.address ?? "");
  const [city, setCity] = useState(() => existing?.city ?? "TP. Hồ Chí Minh");
  const [hotline, setHotline] = useState(() => existing?.hotline ?? "");
  const [status, setStatus] = useState<CinemaStatus>(() => existing?.status ?? "ACTIVE");

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) {
      errs.name = "Tên rạp không được để trống";
    } else if (name.trim().length > 150) {
      errs.name = "Tên rạp tối đa 150 ký tự";
    }

    if (!address.trim()) {
      errs.address = "Địa chỉ không được để trống";
    } else if (address.trim().length > 255) {
      errs.address = "Địa chỉ tối đa 255 ký tự";
    }

    if (city && city.trim().length > 100) {
      errs.city = "Tên thành phố tối đa 100 ký tự";
    }

    if (hotline && hotline.trim().length > 0) {
      const hotlineRegex = /^[0-9+()\s.-]{6,20}$/;
      if (!hotlineRegex.test(hotline.trim())) {
        errs.hotline = "Số hotline không hợp lệ (từ 6–20 chữ số hoặc ký tự +, -, .)";
      }
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setErrorMsg(null);

    const payload: CinemaRequest = {
      name: name.trim(),
      address: address.trim(),
      city: city.trim() || null,
      hotline: hotline.trim() || null,
      status,
    };

    try {
      if (isEdit && existing) {
        await cinemaApiService.update(existing.id, payload);
      } else {
        await cinemaApiService.create(payload);
      }
      onSuccess();
    } catch (err) {
      setErrorMsg(getErrorMessage(err, isEdit ? "Không thể cập nhật rạp" : "Không thể tạo rạp"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={() => !saving && onClose()} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ pb: 1, borderBottom: "1px solid", borderColor: "divider" }}>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                {isEdit ? `Cập nhật cụm rạp: ${existing?.name}` : "Thêm cụm rạp mới"}
              </h3>
              <p className="text-xs text-slate-500">
                {isEdit ? "Chỉnh sửa thông tin rạp chiếu trong hệ thống" : "Khai báo địa điểm cụm rạp mới"}
              </p>
            </div>
          </div>
        </DialogTitle>

        <DialogContent sx={{ p: 3, display: "flex", flexDirection: "column", gap: 2.5 }}>
          {errorMsg && (
            <Alert severity="error" onClose={() => setErrorMsg(null)}>
              {errorMsg}
            </Alert>
          )}

          <TextField
            label="Tên cụm rạp"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: "" }));
            }}
            error={Boolean(fieldErrors.name)}
            helperText={fieldErrors.name}
            placeholder="Ví dụ: CineStar Landmark, CGV Vincom..."
            size="small"
            fullWidth
            required
            autoFocus
          />

          <TextField
            label="Địa chỉ chi tiết"
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              if (fieldErrors.address) setFieldErrors((prev) => ({ ...prev, address: "" }));
            }}
            error={Boolean(fieldErrors.address)}
            helperText={fieldErrors.address}
            placeholder="Số nhà, đường, phường/xã, quận/huyện..."
            size="small"
            fullWidth
            required
            slotProps={{
              input: {
                startAdornment: <MapPin className="mr-2 h-4 w-4 text-slate-400" />,
              },
            }}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              label="Tỉnh / Thành phố"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                if (fieldErrors.city) setFieldErrors((prev) => ({ ...prev, city: "" }));
              }}
              error={Boolean(fieldErrors.city)}
              helperText={fieldErrors.city}
              placeholder="TP. Hồ Chí Minh, Hà Nội..."
              size="small"
              fullWidth
            />

            <TextField
              label="Số hotline"
              value={hotline}
              onChange={(e) => {
                setHotline(e.target.value);
                if (fieldErrors.hotline) setFieldErrors((prev) => ({ ...prev, hotline: "" }));
              }}
              error={Boolean(fieldErrors.hotline)}
              helperText={fieldErrors.hotline}
              placeholder="028.7300.8888"
              size="small"
              fullWidth
              slotProps={{
                input: {
                  startAdornment: <Phone className="mr-2 h-4 w-4 text-slate-400" />,
                },
              }}
            />
          </div>

          <FormControl fullWidth size="small">
            <InputLabel id="cinema-status-label">Trạng thái hoạt động</InputLabel>
            <Select
              labelId="cinema-status-label"
              label="Trạng thái hoạt động"
              value={status}
              onChange={(e) => setStatus(e.target.value as CinemaStatus)}
            >
              {(Object.keys(CINEMA_STATUS_LABEL) as CinemaStatus[]).map((st) => (
                <MenuItem key={st} value={st}>
                  {CINEMA_STATUS_LABEL[st]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, borderTop: "1px solid", borderColor: "divider" }}>
          <Button variant="outlined" color="inherit" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={saving}
            startIcon={saving && <CircularProgress size={16} color="inherit" />}
          >
            {saving ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Tạo rạp"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
