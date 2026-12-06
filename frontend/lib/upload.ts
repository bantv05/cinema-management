export async function uploadImage(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ url: string }> {
  onProgress?.(30);

  const formData = new FormData();
  formData.append("file", file);

  onProgress?.(60);

  const res = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(errorData?.error || "Không thể tải ảnh lên máy chủ");
  }

  const data = await res.json();
  onProgress?.(100);

  return { url: data.url };
}
