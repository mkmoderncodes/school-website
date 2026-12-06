// File uploads (gallery photos, event images, avatars, documents) kept on disk
// in server/data/uploads/<bucket>/ and served from /uploads/<bucket>/<file>.
const fs = require("fs");
const path = require("path");
const config = require("./config");
const { ApiError } = require("./rest");
const { requireUser } = require("./auth");

const IMG = ["jpg", "jpeg", "png", "gif", "webp"];
const BUCKETS = {
  avatars: { who: "user", exts: IMG },
  gallery: { who: "admin", exts: IMG },
  events: { who: "admin", exts: IMG },
  documents: { who: "admin", exts: [...IMG, "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx"] },
};
const MIME = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp",
  pdf: "application/pdf", doc: "application/msword", xls: "application/vnd.ms-excel", ppt: "application/vnd.ms-powerpoint",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
const UPLOAD_ROOT = () => path.join(config.DATA_DIR, "uploads");

// Make sure the bytes really are what the extension claims.
function looksRight(ext, b) {
  const hex = (n) => b.subarray(0, n).toString("hex");
  if (ext === "jpg" || ext === "jpeg") return hex(3) === "ffd8ff";
  if (ext === "png") return hex(4) === "89504e47";
  if (ext === "gif") return b.subarray(0, 4).toString() === "GIF8";
  if (ext === "webp") return b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP";
  if (ext === "pdf") return b.subarray(0, 4).toString() === "%PDF";
  if (["docx", "xlsx", "pptx"].includes(ext)) return hex(2) === "504b";
  if (["doc", "xls", "ppt"].includes(ext)) return hex(4) === "d0cf11e0";
  return false;
}

function upload(req, bucketName, fileName, body) {
  const bucket = BUCKETS[bucketName];
  if (!bucket) throw new ApiError(404, "Unknown storage bucket", "bucket_not_found");
  const user = requireUser(req);
  if (bucket.who === "admin" && user.role !== "admin") throw new ApiError(403, "Only admins can upload here.", "42501");
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/.test(fileName)) throw new ApiError(400, "Invalid file name", "invalid_key");
  const ext = fileName.split(".").pop().toLowerCase();
  if (!bucket.exts.includes(ext)) throw new ApiError(400, `Files of type .${ext} are not allowed here.`, "invalid_mime_type");
  if (!body.length) throw new ApiError(400, "Empty file", "empty_file");
  if (!looksRight(ext, body)) throw new ApiError(400, "The file content does not match its extension.", "invalid_mime_type");
  const dir = path.join(UPLOAD_ROOT(), bucketName);
  fs.mkdirSync(dir, { recursive: true });
  try {
    fs.writeFileSync(path.join(dir, fileName), body, { flag: "wx" });
  } catch (e) {
    if (e.code === "EEXIST") throw new ApiError(409, "A file with this name already exists.", "Duplicate");
    throw e;
  }
  return { path: `${bucketName}/${fileName}`, url: `/uploads/${bucketName}/${fileName}` };
}

function serve(res, bucketName, fileName, headers) {
  const bucket = BUCKETS[bucketName];
  if (!bucket || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/.test(fileName)) return false;
  const file = path.join(UPLOAD_ROOT(), bucketName, fileName);
  if (!file.startsWith(UPLOAD_ROOT() + path.sep) || !fs.existsSync(file)) return false;
  const ext = fileName.split(".").pop().toLowerCase();
  const data = fs.readFileSync(file);
  res.writeHead(200, {
    ...headers,
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Content-Length": data.length,
    "Cache-Control": "public, max-age=3600",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  });
  res.end(data);
  return true;
}

module.exports = { upload, serve, BUCKETS };
