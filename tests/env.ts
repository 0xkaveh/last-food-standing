import { mkdtempSync } from "fs";
import { tmpdir } from "os";
import path from "path";

process.env.LFS_DATA_DIR = mkdtempSync(path.join(tmpdir(), "lfs-"));
process.env.COOKIE_SECRET = "test-cookie-secret-please-change";
process.env.IP_SALT = "test-ip-salt";
process.env.ADMIN_SECRET = "test-admin-secret";
process.env.ALLOW_PREVIEW_COUNTRY = "0";
process.env.IP_DEVICE_CAP = "8";
process.env.REVEAL_HOUR_UTC = "21";
process.env.TRUST_PROXY = "1";
