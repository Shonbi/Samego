import { getSupabase, REVIEW_IMAGES_BUCKET } from "@/lib/supabase";

export const CATEGORIES = [
  {
    key: "music",
    field: "musicRating",
    label: "ดนตรี",
    desc: "ฝีมือการเล่น เสียง และความเป็นมืออาชีพทางดนตรี",
    icon: "🎸",
  },
  {
    key: "show",
    field: "showRating",
    label: "โชว์โดยรวม",
    desc: "การแสดงบนเวที พลังงาน และการเข้าถึงผู้ชม",
    icon: "🎤",
  },
  {
    key: "setlist",
    field: "setlistRating",
    label: "การจัดลิสต์เพลง & ความเหมาะสมกับงาน",
    desc: "เลือกเพลงและลำดับได้เหมาะกับบรรยากาศและกลุ่มคนในงาน",
    icon: "🎶",
  },
] as const;

export const EVENT_TYPES = [
  "งานแต่งงาน",
  "งานบริษัท/อีเวนต์",
  "ร้านอาหาร/ผับ",
  "คอนเสิร์ต/เทศกาล",
  "งานส่วนตัว",
  "งานอื่น ๆ",
] as const;

export const ROLES = [
  "ผู้ว่าจ้าง/ผู้จัดงาน",
  "แขกในงาน",
  "ผู้ชม",
  "เจ้าของสถานที่",
  "เพื่อนนักดนตรี",
] as const;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type Gig = {
  id: number;
  name: string;
  venue: string;
  eventType: string;
  eventDate: string;
  createdAt: string;
};

export type Review = {
  id: number;
  gigId: number | null;
  eventName: string;
  reviewerName: string;
  reviewerRole: string;
  musicRating: number;
  showRating: number;
  setlistRating: number;
  comment: string;
  imageUrl: string;
  visible: boolean;
  createdAt: string;
};

export type Averages = {
  count: number;
  music: number;
  show: number;
  setlist: number;
  total: number;
};

export type GigWithStats = Gig & {
  stats: Averages;
};

type DbGigRow = {
  id: number;
  name: string;
  venue: string;
  event_type: string;
  event_date: string;
  created_at: string;
};

type DbReviewRow = {
  id: number;
  gig_id: number | null;
  event_name: string;
  reviewer_name: string;
  reviewer_role: string;
  music_rating: number;
  show_rating: number;
  setlist_rating: number;
  comment: string;
  image_url: string;
  visible: boolean;
  created_at: string;
};

function mapGig(row: DbGigRow): Gig {
  return {
    id: row.id,
    name: row.name,
    venue: row.venue ?? "",
    eventType: row.event_type ?? "งานอื่น ๆ",
    eventDate: row.event_date ?? "",
    createdAt: row.created_at,
  };
}

function mapReview(row: DbReviewRow): Review {
  return {
    id: row.id,
    gigId: row.gig_id ?? null,
    eventName: row.event_name ?? "",
    reviewerName: row.reviewer_name,
    reviewerRole: row.reviewer_role ?? "ผู้ชม",
    musicRating: row.music_rating,
    showRating: row.show_rating,
    setlistRating: row.setlist_rating,
    comment: row.comment ?? "",
    imageUrl: row.image_url ?? "",
    visible: row.visible,
    createdAt: row.created_at,
  };
}

export function computeAverages(items: Review[]): Averages {
  const count = items.length;
  if (count === 0) {
    return { count: 0, music: 0, show: 0, setlist: 0, total: 0 };
  }
  let musicSum = 0;
  let showSum = 0;
  let setlistSum = 0;
  for (const r of items) {
    musicSum += r.musicRating;
    showSum += r.showRating;
    setlistSum += r.setlistRating;
  }
  const music = musicSum / count;
  const show = showSum / count;
  const setlist = setlistSum / count;
  return {
    count,
    music,
    show,
    setlist,
    total: (music + show + setlist) / 3,
  };
}

export function computeGigsWithStats(
  gigList: Gig[],
  visibleReviews: Review[],
): GigWithStats[] {
  const byGig = new Map<number, Review[]>();
  for (const r of visibleReviews) {
    if (r.gigId == null) continue;
    const arr = byGig.get(r.gigId);
    if (arr) {
      arr.push(r);
    } else {
      byGig.set(r.gigId, [r]);
    }
  }
  return gigList.map((g) => ({
    ...g,
    stats: computeAverages(byGig.get(g.id) ?? []),
  }));
}

export function formatDate(value: string | Date): string {
  if (!value) return "";
  const d = typeof value === "string" ? new Date(value) : value;
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function detectImageType(
  buffer: ArrayBuffer,
): { ext: ".jpg" | ".png" | ".webp"; contentType: string } | null {
  const buf = new Uint8Array(buffer);
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: ".jpg", contentType: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: ".png", contentType: "image/png" };
  }

  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { ext: ".webp", contentType: "image/webp" };
  }

  return null;
}

function randomId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

async function uploadReviewImage(file: File): Promise<string> {
  if (file.size === 0) {
    throw new Error("ไฟล์รูปภาพว่างเปล่า");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("ขนาดรูปภาพต้องไม่เกิน 5 MB");
  }

  const head = await file.slice(0, 12).arrayBuffer();
  const detected = detectImageType(head);
  if (!detected) {
    throw new Error("รองรับเฉพาะไฟล์รูปภาพ JPG, PNG หรือ WebP เท่านั้น");
  }

  const supabase = getSupabase();
  const filePath = `${randomId()}${detected.ext}`;

  const { error } = await supabase.storage
    .from(REVIEW_IMAGES_BUCKET)
    .upload(filePath, file, {
      contentType: detected.contentType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    throw new Error(`อัปโหลดรูปภาพไม่สำเร็จ: ${error.message}`);
  }

  const { data } = supabase.storage
    .from(REVIEW_IMAGES_BUCKET)
    .getPublicUrl(filePath);

  return data.publicUrl;
}

function extractStoragePathFromPublicUrl(imageUrl: string): string | null {
  if (!imageUrl) return null;
  const marker = `/storage/v1/object/public/${REVIEW_IMAGES_BUCKET}/`;
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return null;
  const raw = imageUrl.slice(idx + marker.length).split("?")[0];
  return raw ? decodeURIComponent(raw) : null;
}

export async function fetchPublicHomeData(): Promise<{
  overall: Averages;
  gigs: GigWithStats[];
  reviews: Review[];
}> {
  const supabase = getSupabase();

  const [gigsRes, reviewsRes] = await Promise.all([
    supabase
      .from("gigs")
      .select("id, name, venue, event_type, event_date, created_at")
      .order("event_date", { ascending: false })
      .order("id", { ascending: false }),
    supabase
      .from("reviews")
      .select(
        "id, gig_id, event_name, reviewer_name, reviewer_role, music_rating, show_rating, setlist_rating, comment, image_url, visible, created_at",
      )
      .eq("visible", true)
      .order("created_at", { ascending: false }),
  ]);

  if (gigsRes.error) throw new Error(gigsRes.error.message);
  if (reviewsRes.error) throw new Error(reviewsRes.error.message);

  const gigList = (gigsRes.data as DbGigRow[]).map(mapGig);
  const reviewList = (reviewsRes.data as DbReviewRow[]).map(mapReview);

  return {
    overall: computeAverages(reviewList),
    gigs: computeGigsWithStats(gigList, reviewList),
    reviews: reviewList,
  };
}

export async function fetchPublicGigs(): Promise<Gig[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("gigs")
    .select("id, name, venue, event_type, event_date, created_at")
    .order("event_date", { ascending: false })
    .order("id", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as DbGigRow[]).map(mapGig);
}

export async function submitReview(input: {
  musicRating: number;
  showRating: number;
  setlistRating: number;
  reviewerName: string;
  reviewerRole: string;
  eventName: string;
  gigId?: number | null;
  comment: string;
  imageFile?: File | null;
}): Promise<void> {
  const validRating = (n: number) => Number.isInteger(n) && n >= 1 && n <= 5;
  if (
    !validRating(input.musicRating) ||
    !validRating(input.showRating) ||
    !validRating(input.setlistRating)
  ) {
    throw new Error("กรุณาให้คะแนนให้ครบทั้ง 3 หัวข้อ");
  }

  const reviewerName = input.reviewerName.trim().slice(0, 80);
  if (!reviewerName) {
    throw new Error("กรุณากรอกชื่อผู้รีวิว");
  }

  const reviewerRole = input.reviewerRole.trim().slice(0, 40) || "ผู้ชม";
  const eventName = input.eventName.trim().slice(0, 120);
  const comment = input.comment.trim().slice(0, 1500);
  const gigId =
    typeof input.gigId === "number" && Number.isInteger(input.gigId) && input.gigId > 0
      ? input.gigId
      : null;

  let imageUrl = "";
  if (input.imageFile) {
    imageUrl = await uploadReviewImage(input.imageFile);
  }

  const supabase = getSupabase();
  const { error } = await supabase.from("reviews").insert({
    gig_id: gigId,
    event_name: eventName,
    reviewer_name: reviewerName,
    reviewer_role: reviewerRole,
    music_rating: input.musicRating,
    show_rating: input.showRating,
    setlist_rating: input.setlistRating,
    comment,
    image_url: imageUrl,
    visible: true,
  });

  if (error) {
    throw new Error("บันทึกรีวิวไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
  }
}

export async function checkIsAdmin(): Promise<boolean> {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc("is_admin");
  if (error) return false;
  return Boolean(data);
}

export async function fetchAdminData(): Promise<{
  allReviews: Review[];
  gigs: GigWithStats[];
}> {
  const supabase = getSupabase();

  const [gigsRes, reviewsRes] = await Promise.all([
    supabase
      .from("gigs")
      .select("id, name, venue, event_type, event_date, created_at")
      .order("event_date", { ascending: false })
      .order("id", { ascending: false }),
    supabase
      .from("reviews")
      .select(
        "id, gig_id, event_name, reviewer_name, reviewer_role, music_rating, show_rating, setlist_rating, comment, image_url, visible, created_at",
      )
      .order("created_at", { ascending: false }),
  ]);

  if (gigsRes.error) throw new Error(gigsRes.error.message);
  if (reviewsRes.error) throw new Error(reviewsRes.error.message);

  const gigList = (gigsRes.data as DbGigRow[]).map(mapGig);
  const allReviews = (reviewsRes.data as DbReviewRow[]).map(mapReview);
  const visibleReviews = allReviews.filter((r) => r.visible);

  return {
    allReviews,
    gigs: computeGigsWithStats(gigList, visibleReviews),
  };
}

export async function addGig(input: {
  name: string;
  venue: string;
  eventType: string;
  eventDate: string;
}): Promise<void> {
  const name = input.name.trim().slice(0, 120);
  if (!name) throw new Error("กรุณากรอกชื่องาน");

  const supabase = getSupabase();
  const { error } = await supabase.from("gigs").insert({
    name,
    venue: input.venue.trim().slice(0, 120),
    event_type: input.eventType.trim().slice(0, 60) || "งานอื่น ๆ",
    event_date: input.eventDate.trim().slice(0, 20),
  });

  if (error) throw new Error(`เพิ่มผลงานไม่สำเร็จ: ${error.message}`);
}

export async function deleteGig(id: number): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase.from("gigs").delete().eq("id", id);
  if (error) throw new Error(`ลบผลงานไม่สำเร็จ: ${error.message}`);
}

export async function toggleReviewVisibility(
  id: number,
  visible: boolean,
): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase
    .from("reviews")
    .update({ visible })
    .eq("id", id);
  if (error) throw new Error(`อัปเดตสถานะรีวิวไม่สำเร็จ: ${error.message}`);
}

export async function deleteReview(id: number, imageUrl: string): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase.from("reviews").delete().eq("id", id);
  if (error) throw new Error(`ลบรีวิวไม่สำเร็จ: ${error.message}`);

  const storagePath = extractStoragePathFromPublicUrl(imageUrl);
  if (storagePath) {
    await supabase.storage.from(REVIEW_IMAGES_BUCKET).remove([storagePath]);
  }
}
