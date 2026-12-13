const multer = require("multer");

const storage = multer.memoryStorage();

const upload = multer({
    storage,
    limits: {
        fileSize: 16 * 1024 * 1024, // 16 MB
    },
    fileFilter: (req, file, callback) => {
        if (file.mimetype.startsWith("video/")) {
            callback(null, true);
        } else {
            callback(new Error("Solo se permiten archivos de video"));
        }
    }
});

module.exports = upload;