import { NextRequest, NextResponse } from 'next/server';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';

const ALLOWED_IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg', '.gif']);
const ALLOWED_MODEL_EXT = new Set(['.glb', '.gltf']);

function sanitizeBaseName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64) || 'item_asset';
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const files = formData.getAll('files').filter((f): f is File => f instanceof File);

    if (files.length === 0) {
      return NextResponse.json(
        { error: 'Không có tệp nào được gửi lên.' },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'items');
    await mkdir(uploadDir, { recursive: true });

    const uploaded: {
      originalName: string;
      savedName: string;
      url: string;
      kind: 'image' | 'model3d';
      size: number;
    }[] = [];

    for (const file of files) {
      const ext = path.extname(file.name).toLowerCase();
      const isImage = ALLOWED_IMAGE_EXT.has(ext);
      const isModel = ALLOWED_MODEL_EXT.has(ext);

      if (!isImage && !isModel) {
        continue;
      }

      const maxBytes = isModel ? 25 * 1024 * 1024 : 5 * 1024 * 1024;
      if (file.size > maxBytes) {
        continue;
      }

      const baseName = sanitizeBaseName(path.basename(file.name, ext));
      const savedName = `${baseName}_${Date.now().toString().slice(-5)}${ext}`;
      const targetPath = path.join(uploadDir, savedName);

      const arrayBuffer = await file.arrayBuffer();
      await writeFile(targetPath, Buffer.from(arrayBuffer));

      uploaded.push({
        originalName: file.name,
        savedName,
        url: `/uploads/items/${savedName}`,
        kind: isImage ? 'image' : 'model3d',
        size: file.size,
      });
    }

    if (uploaded.length === 0) {
      return NextResponse.json(
        { error: 'Không có tệp hợp lệ (.png, .jpg, .webp, .svg, .glb, .gltf).' },
        { status: 400 }
      );
    }

    return NextResponse.json({ uploaded });
  } catch (err) {
    return NextResponse.json(
      { error: `Lỗi tải tệp lên server: ${err instanceof Error ? err.message : String(err)}` },
      { status: 500 }
    );
  }
}
