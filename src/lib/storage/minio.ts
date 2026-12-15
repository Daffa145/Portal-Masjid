import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

function getMinioConfig() {
  const endpoint = process.env.MINIO_ENDPOINT;
  const accessKeyId = process.env.MINIO_ACCESS_KEY;
  const secretAccessKey = process.env.MINIO_SECRET_KEY;
  const bucket = process.env.MINIO_BUCKET ?? "portal-masjid";
  const region = process.env.MINIO_REGION ?? "us-east-1";
  const publicUrlBase = (
    process.env.MINIO_PUBLIC_URL ?? `${endpoint?.replace(/\/$/, "")}/${bucket}`
  ).replace(/\/$/, "");

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "MINIO_ENDPOINT, MINIO_ACCESS_KEY, dan MINIO_SECRET_KEY wajib diisi di .env."
    );
  }

  return { endpoint, accessKeyId, secretAccessKey, bucket, region, publicUrlBase };
}

function createMinioClient() {
  const cfg = getMinioConfig();
  return {
    client: new S3Client({
      region: cfg.region,
      endpoint: cfg.endpoint,
      forcePathStyle: true,
      credentials: {
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretAccessKey,
      },
    }),
    ...cfg,
  };
}

export async function uploadToMinio(params: {
  key: string;
  body: Buffer;
  contentType: string;
}): Promise<{ key: string; publicUrl: string }> {
  const { client, bucket, publicUrlBase } = createMinioClient();

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
    })
  );

  return {
    key: params.key,
    publicUrl: `${publicUrlBase}/${params.key}`,
  };
}

export async function deleteFromMinio(key: string): Promise<void> {
  const { client, bucket } = createMinioClient();
  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}
