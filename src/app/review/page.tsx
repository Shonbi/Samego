import ReviewForm from "./ReviewForm";

export const metadata = { title: "เขียนรีวิว — SAMEGO" };

export default function ReviewPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12">
      <h1 className="animate-fade-up text-3xl font-black">เขียนรีวิววง SAMEGO</h1>
      <p
        className="animate-fade-up mt-2 text-white/60"
        style={{ animationDelay: "80ms" }}
      >
        ให้คะแนน 1–5 ดาว ใน 3 หัวข้อ แล้วเล่าความรู้สึกของคุณ ใช้เวลาไม่ถึง 1 นาที
      </p>
      <ReviewForm />
    </main>
  );
}
