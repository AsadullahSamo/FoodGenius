```markdown
# Storage Service

## Purpose
Handles file upload workflows (presigned URLs and remote object deletion). The current implementation in `src/controllers/storageController.js` returns 501 Not Implemented for presign/delete; this document describes the intended API and the configuration required to implement it.

## Endpoints
Base path: `/storage` (protected)

### POST /storage/presign (Protected)
Request a presigned URL for an upload. Expected input: `{ filename: string, contentType?: string, keyPrefix?: string }`.

Expected response (when implemented):
```
{ "success": true, "data": { "url": "https://...", "fields": { ... }, "key": "uploads/userid/uuid-filename" } }
```

### DELETE /storage/object (Protected)
Request remote delete for an object. Input: `{ key: string }`.

Expected response:
```
{ "success": true, "message": "Deleted" }
```

## Current Status
- Controller `src/controllers/storageController.js` returns 501 for both endpoints as AWS S3 integration was deferred.

## How to implement (notes)
- Add AWS SDK v3 dependency (e.g., `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner`).
- Environment variables required:
  - `AWS_REGION`
  - `AWS_ACCESS_KEY_ID`
  - `AWS_SECRET_ACCESS_KEY`
  - `S3_BUCKET`
- Presign flow: create a `PutObjectCommand` and use `getSignedUrl` to produce a presigned URL; optionally use multipart upload for large files.
- Security: ensure the presigned key includes a safe prefix (e.g., per-user) to avoid overwriting unrelated objects.

## Example Presign Implementation (sketch)
```
// pseudocode
const command = new PutObjectCommand({ Bucket: S3_BUCKET, Key: key, ContentType: contentType });
const url = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
return { url, key };
```

## Notes
- Consider adding server-side validation for allowed content types and max file size.
- Add audit logs for deletes.

```
