export async function getPresignedUrl(req, res, next) {
  try {
    return res.status(501).json({ success: false, message: 'Not implemented: AWS S3 presign will be added later' });
  } catch (err) {
    next(err);
  }
}

export async function deleteObject(req, res, next) {
  try {
    return res.status(501).json({ success: false, message: 'Not implemented: AWS S3 delete will be added later' });
  } catch (err) {
    next(err);
  }
}
