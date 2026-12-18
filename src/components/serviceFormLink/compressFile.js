// Ported from Bizpole-One-Client src/utils/compressFile.ts (customer-site copy).
const IMAGE_MAX_MB = 1;
const IMAGE_MAX_DIM = 1920;
const IMAGE_QUALITY = 0.8;
async function compressImage(file) {
    if (file.size <= IMAGE_MAX_MB * 1024 * 1024)
        return file;
    return new Promise((resolve) => {
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);
        img.onload = () => {
            URL.revokeObjectURL(objectUrl);
            let { width, height } = img;
            if (width > IMAGE_MAX_DIM || height > IMAGE_MAX_DIM) {
                if (width >= height) {
                    height = Math.round((height * IMAGE_MAX_DIM) / width);
                    width = IMAGE_MAX_DIM;
                }
                else {
                    width = Math.round((width * IMAGE_MAX_DIM) / height);
                    height = IMAGE_MAX_DIM;
                }
            }
            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            canvas.getContext("2d").drawImage(img, 0, 0, width, height);
            canvas.toBlob((blob) => {
                if (blob) {
                    resolve(new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }));
                }
                else {
                    resolve(file);
                }
            }, "image/jpeg", IMAGE_QUALITY);
        };
        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(file);
        };
        img.src = objectUrl;
    });
}
/**
 * Compresses a file before upload.
 * - Images (JPEG/PNG) > 1MB: resized + quality-reduced via Canvas. Output is a valid JPEG.
 * - PDFs: compressed server-side (gzip). No client-side action needed.
 * - Other types: returned as-is.
 */
export async function compressFileForUpload(file) {
    if (file.type === "image/jpeg" || file.type === "image/jpg" || file.type === "image/png") {
        return compressImage(file);
    }
    return file;
}
