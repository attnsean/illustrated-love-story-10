"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { DbGuest, DbProject, DbEvent, DbWish, isDefaultStorageUrl } from "../../lib/resolveProject";
import { ASSETS } from "../../lib/assets";
import { AnimatedCoupleName, AnimatedTitle } from "./AnimatedHeaders";

export { ASSETS };

interface Props {
  guestName: string;
  guest?: DbGuest | null;
  project?: DbProject | null;
  events?: DbEvent[] | null;
  wishes?: DbWish[] | null;
  stats?: {
    attending: number;
    wishes: number;
  };
  existingRsvp?: any | null;
}

const formatHonorific = (name?: string | null, prefix: string = "") => {
  if (!name || !name.trim()) return "";
  const trimmed = name.trim();
  if (/^(bpk\.?|bapak|ibu|alm\.?|almarhum|almarhumah)/i.test(trimmed)) return trimmed;
  return `${prefix} ${trimmed}`.trim();
};

const formatParent = (name?: string | null, isFather: boolean = true, isDeceased: boolean = false) => {
  if (!name || !name.trim()) return "";
  const trimmed = name.trim();
  const prefix = isFather ? "Bpk." : "Ibu";
  const deceasedPrefix = isFather ? "(Alm.)" : "(Almh.)";

  if (/^(alm\.?|almarhum|almarhumah|\(alm\.?\)|\(almarhum\)|\(almarhumah\))/i.test(trimmed)) {
    return trimmed;
  }
  if (/^(bpk\.?|bapak|ibu|h\.|hj\.|dr\.|drs\.|dra\.|prof\.)/i.test(trimmed)) {
    return isDeceased ? `${deceasedPrefix} ${trimmed}` : trimmed;
  }
  return isDeceased ? `${deceasedPrefix} ${prefix} ${trimmed}` : `${prefix} ${trimmed}`;
};

const formatParentsSentence = (
  childGender: "daughter" | "son",
  father?: string | null,
  fatherDeceased: boolean = false,
  mother?: string | null,
  motherDeceased: boolean = false
) => {
  const f = formatParent(father, true, fatherDeceased);
  const m = formatParent(mother, false, motherDeceased);
  const label = childGender === "daughter" ? "Putri dari" : "Putra dari";

  if (f && m) return `${label} ${f} & ${m}`;
  if (f) return `${label} ${f}`;
  if (m) return `${label} ${m}`;
  return "";
};

export default function RightSidebar({ guestName, guest, project, events, wishes: initialWishes, stats, existingRsvp }: Props) {
  // Couple Info
  const brideNickname = project?.bride_nickname || "Annisa";
  const groomNickname = project?.groom_nickname || "Firman";
  const brideFull = project?.bride_name || "Annisa Rahmawati";
  const groomFull = project?.groom_name || "Firman Hidayat";
  const cleanBrideFull = (brideFull || "").replace(/NIngrum/g, "Ningrum");
  const cleanGroomFull = groomFull || "";

  const isDemo = !project || (!project.id && !project.project_name);
  const defaultBrideFather = "Bpk. H. Faisal Bahri";
  const defaultBrideMother = "Ibu Hj. Aminah Bahri";
  const defaultGroomFather = "Bpk. H. Irfan Maulana";
  const defaultGroomMother = "Ibu Hj. Dewi Sartika";

  const brideFather = (project as any)?.bride_father?.trim() || (isDemo ? defaultBrideFather : "");
  const brideMother = (project as any)?.bride_mother?.trim() || (isDemo ? defaultBrideMother : "");
  const brideFatherDeceased = Boolean((project as any)?.bride_father_deceased);
  const brideMotherDeceased = Boolean((project as any)?.bride_mother_deceased);
  const brideInstagram = (project as any)?.bride_instagram?.trim()?.replace(/^@/, "") || (isDemo ? "annisa.rahma" : "");
  const bridePhoto = (!isDefaultStorageUrl((project as any)?.bride_photo_url) ? (project as any)?.bride_photo_url : null);

  const groomFather = (project as any)?.groom_father?.trim() || (isDemo ? defaultGroomFather : "");
  const groomMother = (project as any)?.groom_mother?.trim() || (isDemo ? defaultGroomMother : "");
  const groomFatherDeceased = Boolean((project as any)?.groom_father_deceased);
  const groomMotherDeceased = Boolean((project as any)?.groom_mother_deceased);
  const groomInstagram = (project as any)?.groom_instagram?.trim()?.replace(/^@/, "") || (isDemo ? "firman.hidayat" : "");
  const groomPhoto = (!isDefaultStorageUrl((project as any)?.groom_photo_url) ? (project as any)?.groom_photo_url : null);

  const religion = ((project as any)?.religion || "").toLowerCase();

  const brideParentsText = formatParentsSentence("daughter", brideFather, brideFatherDeceased, brideMother, brideMotherDeceased);
  const groomParentsText = formatParentsSentence("son", groomFather, groomFatherDeceased, groomMother, groomMotherDeceased);

  // Event Info
  const mainEvent = events && events.length > 0 ? events[0] : null;
  const weddingDateRaw = mainEvent?.event_date || project?.wedding_date || "2028-02-02";
  
  const getParsedWeddingDate = () => {
    const raw = (project as any)?.countdown_target || mainEvent?.event_date || (project as any)?.wedding_date || weddingDateRaw;
    if (!raw) {
      return { day: "02", monthYear: "February 2028", fullDate: "02 . 02 . 2028" };
    }

    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];

    if (typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
      const [y, m, d] = raw.trim().split("-");
      const monthIndex = parseInt(m, 10) - 1;
      return {
        day: d.padStart(2, "0"),
        monthYear: `${monthNames[monthIndex] || "February"} ${y}`,
        fullDate: `${d.padStart(2, "0")} . ${m.padStart(2, "0")} . ${y}`
      };
    }

    const d = new Date(raw);
    if (!isNaN(d.getTime())) {
      const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Jakarta",
        day: "2-digit",
        month: "long",
        year: "numeric"
      });
      const parts = formatter.formatToParts(d);
      const day = parts.find(p => p.type === "day")?.value || "02";
      const month = parts.find(p => p.type === "month")?.value || "February";
      const year = parts.find(p => p.type === "year")?.value || "2028";

      const numFormatter = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Jakarta",
        month: "2-digit"
      });
      const month2Digit = numFormatter.format(d);

      return {
        day: day.padStart(2, "0"),
        monthYear: `${month} ${year}`,
        fullDate: `${day.padStart(2, "0")} . ${month2Digit} . ${year}`
      };
    }

    return { day: "02", monthYear: "February 2028", fullDate: "02 . 02 . 2028" };
  };

  const { day: calendarDay, monthYear: calendarMonthYear, fullDate: formattedDate } = getParsedWeddingDate();

  const getEventTitle = (evt: any, idx: number) => {
    if (evt.custom_label && evt.custom_label.trim()) {
      return evt.custom_label.trim();
    }
    const type = (evt.event_type || "").toLowerCase();
    switch (type) {
      case "akad":
        return "Akad Nikah";
      case "resepsi":
        return "Resepsi Pernikahan";
      case "pemberkatan":
        return "Pemberkatan";
      case "siraman":
        return "Siraman";
      case "midodareni":
        return "Midodareni";
      case "pengajian":
        return "Pengajian";
      case "syukuran":
        return "Syukuran";
      case "pawiwahan":
        return "Pawiwahan";
      case "ngaben":
        return "Ngaben";
      default:
        return `Acara ${idx + 1}`;
    }
  };

  const formatDateDisplay = (dateStr?: string | null) => {
    if (!dateStr) return formattedDate;
    try {
      const parts = dateStr.split("T")[0].split("-");
      if (parts.length === 3) {
        return `${parts[2]} . ${parts[1]} . ${parts[0]}`;
      }
      return dateStr;
    } catch {
      return formattedDate;
    }
  };

  const formatEventTimeDisplay = (timeStr?: string | null, endTimeStr?: string | null) => {
    if (!timeStr || !timeStr.trim()) return "15:00";
    let formatted = timeStr.trim().replace(/(\d)\.(\d)/g, "$1:$2");
    if (formatted.includes("-")) {
      const parts = formatted.split("-").map((p) => p.trim());
      formatted = parts.join(" - ");
    }
    if (endTimeStr && endTimeStr.trim()) {
      const endClean = endTimeStr.trim().replace(/(\d)\.(\d)/g, "$1:$2");
      formatted = `${formatted} - ${endClean}`;
    }
    return formatted;
  };
  const formattedTime = formatEventTimeDisplay(mainEvent?.event_time || (project as any)?.wedding_time || "15:00", mainEvent?.end_time);

  const venueName = mainEvent?.venue_name || (project as any)?.venue_name || "Villa Dago";
  const venueAddress = mainEvent?.venue_address || (project as any)?.venue_address || "";
  const mapsUrl = mainEvent?.venue_maps_url || (project as any)?.venue_maps_url || "https://maps.google.com/?q=Villa+Dago+Bandung";

  // Countdown Timer
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  useEffect(() => {
    const getTargetTimestamp = () => {
      if ((project as any)?.countdown_target) {
        const t = new Date((project as any).countdown_target).getTime();
        if (!isNaN(t)) return t;
      }
      const dateStr = weddingDateRaw || "2028-02-02";
      let timeStr = "15:00:00";
      const rawT = mainEvent?.event_time || (project as any)?.wedding_time;
      if (rawT && typeof rawT === "string") {
        const match = rawT.match(/(\d{1,2})[:.](\d{2})/);
        if (match) {
          timeStr = `${match[1].padStart(2, "0")}:${match[2]}:00`;
        } else if (rawT.length === 5) {
          timeStr = rawT + ":00";
        }
      }
      const isoStr = dateStr + "T" + timeStr;
      const parsed = new Date(isoStr).getTime();
      if (!isNaN(parsed)) return parsed;
      const fallback = new Date(dateStr).getTime();
      if (!isNaN(fallback)) return fallback;
      return new Date("2028-02-02T15:00:00").getTime();
    };

    const targetTime = getTargetTimestamp();
    const updateCountdown = () => {
      const now = Date.now();
      const diff = Math.max(0, targetTime - now);
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((diff % (1000 * 60)) / 1000),
      });
    };
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [(project as any)?.countdown_target, weddingDateRaw, mainEvent?.event_time]);

  // Story Milestones
  const rawDbStories = (project as any)?.love_story_items || (project as any)?.wedding_stories;
  let dbStories: any[] = [];
  try {
    if (Array.isArray(rawDbStories)) {
      dbStories = rawDbStories;
    } else if (typeof rawDbStories === "string") {
      dbStories = JSON.parse(rawDbStories);
    }
  } catch {}

  const defaultMilestones = [
    {
      year: "2019",
      title: "First Met",
      story: "Berawal dari perkenalan singkat di sebuah kedai kopi kecil di sudut Jakarta, dua dunia perlahan mulai menyatu.",
      icon: ASSETS.timelineBouquet
    },
    {
      year: "2020",
      title: "The Spark",
      story: "Melalui banyak hujan dan kemarau bersama, kami menyadari bahwa tempat ternyaman adalah bersandar pada satu sama lain.",
      icon: ASSETS.timelineRingBox
    },
    {
      year: "2023",
      title: "The Proposal",
      story: "Dalam sebuah makan malam sederhana, sebuah cincin tersemat sebagai tanda komitmen untuk melangkah ke cerita selanjutnya.",
      icon: ASSETS.timelineHands
    }
  ];

  const stories = Array.isArray(dbStories) && dbStories.length > 0 ? dbStories : defaultMilestones;

  // Cashless & Bank Info
  let rawPaymentAccounts: any[] = [];
  try {
    if (Array.isArray((project as any)?.payment_accounts)) {
      rawPaymentAccounts = (project as any).payment_accounts;
    } else if (typeof (project as any)?.payment_accounts === "string") {
      rawPaymentAccounts = JSON.parse((project as any).payment_accounts);
    }
  } catch (e) {
    rawPaymentAccounts = [];
  }

  // Filter out empty or dummy account numbers
  const paymentAccounts = (rawPaymentAccounts || []).filter(
    (acc: any) =>
      acc &&
      acc.account_number &&
      String(acc.account_number).trim() !== "" &&
      String(acc.account_number).trim() !== "777555231" &&
      String(acc.account_number).trim() !== "777555333"
  );

  const isCashlessEnabled = Boolean(
    ((project as any)?.has_cashless || (project as any)?.subscriptions?.packages?.has_amplop_digital) &&
    paymentAccounts.length > 0
  );

  // Dress Code
  const hasDresscode = Boolean((project as any)?.has_dresscode && (project as any)?.has_dresscode !== "false");
  const parseDresscodeColors = (): { hex: string; name?: string }[] => {
    const rawColors = (project as any)?.dresscode_colors;
    if (Array.isArray(rawColors) && rawColors.length > 0) {
      return rawColors.map((c: any) => ({
        hex: typeof c === "string" ? c : (c?.hex || c?.color || "#ffffff"),
        name: typeof c === "string" ? c : (c?.name || c?.label || "")
      }));
    }
    if (typeof rawColors === "string" && rawColors.trim()) {
      try {
        const parsed = JSON.parse(rawColors);
        if (Array.isArray(parsed)) {
          return parsed.map((c: any) => ({
            hex: typeof c === "string" ? c : (c?.hex || c?.color || "#ffffff"),
            name: typeof c === "string" ? c : (c?.name || c?.label || "")
          }));
        }
      } catch {}
    }
    return [];
  };
  const dresscodeColors = parseDresscodeColors();
  const dresscodeLabel = (project as any)?.dresscode_note || (project as any)?.dresscode_label || (project as any)?.dresscode_name || "";

  const coverPhoto = (!isDefaultStorageUrl(project?.opening_photo_url) ? project?.opening_photo_url : null)
    || (!isDefaultStorageUrl(project?.cover_photo_url) ? project?.cover_photo_url : null);

  const isGuestLocked = Boolean(guestName && guestName !== "Guest Name" && guestName.trim() !== "");
  const isDeclined = (status?: string | null) => status === "not_attending" || status === "tidak_hadir";

  const [willBeThere, setWillBeThere] = useState<"yes" | "no" | null>(
    existingRsvp ? (isDeclined(existingRsvp.attendance) ? "no" : "yes") : "yes"
  );
  const [rsvpName, setRsvpName] = useState(isGuestLocked ? guestName : "");
  const [rsvpEmail, setRsvpEmail] = useState(guest?.email || "");
  const [rsvpPhone, setRsvpPhone] = useState(guest?.phone || "");
  const [rsvpStatus, setRsvpStatus] = useState<string>(
    existingRsvp ? (isDeclined(existingRsvp.attendance) ? "not_attending" : "attending") : "attending"
  );
  const [guestCount, setGuestCount] = useState<number>(existingRsvp?.pax || 1);
  const [rsvpNotes, setRsvpNotes] = useState<string>("");
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpSuccess, setRsvpSuccess] = useState(false);
  const [hasSubmittedRsvp, setHasSubmittedRsvp] = useState(Boolean(existingRsvp));

  const [isOpened, setIsOpened] = useState(false);
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("open") === "true") {
        setIsOpened(true);
      }
    }
  }, []);

  useEffect(() => {
    if (!isOpened) {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, [isOpened]);

  const handleOpenInvitation = () => {
    setIsOpened(true);
    if (!userPausedRef.current && audioRef.current && !isPlaying) {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  // Wishes State
  const [wishesList, setWishesList] = useState<DbWish[]>(initialWishes || [
    {
      id: "1",
      project_id: project?.id || "",
      name: "Dinda & Rizky",
      message: "Barakallahu lakuma wa baraka alaikuma wa jama'a bainakuma fii khair. Semoga sakinah mawaddah warahmah untuk Annisa & Firman!",
      is_approved: true,
      created_at: new Date().toISOString(),
    },
    {
      id: "2",
      project_id: project?.id || "",
      name: "Fajar & Nisa",
      message: "Selamat menempuh hidup baru Firman & Annisa! Bahagia selalu dunia dan akhirat.",
      is_approved: true,
      created_at: new Date().toISOString(),
    },
  ]);
  const [wishName, setWishName] = useState(guestName !== "Guest Name" ? guestName : "");
  const [wishMessage, setWishMessage] = useState("");
  const [wishSubmitting, setWishSubmitting] = useState(false);
  const [wishSuccess, setWishSuccess] = useState(false);

  // Toast / Copy notification
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2500);
  };

  // Music Player
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userPausedRef = useRef(false);

  useEffect(() => {
    const handleFirstClick = () => {
      if (userPausedRef.current) return;
      if (audioRef.current && !isPlaying) {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    };
    window.addEventListener("click", handleFirstClick, { once: true });
    return () => window.removeEventListener("click", handleFirstClick);
  }, []);

  const toggleMusic = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      userPausedRef.current = true;
    } else {
      userPausedRef.current = false;
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  // RSVP Form Submit
  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) return;
    setRsvpSubmitting(true);

    try {
      const activeProjectId = project?.id || "fc4a817c-0f4b-4f0a-8e92-574e2921d280";
      const finalStatus = willBeThere === "no" ? "tidak_hadir" : (rsvpStatus === "not_attending" ? "tidak_hadir" : "hadir");
      const res = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: activeProjectId,
          guest_id: guest?.id,
          name: rsvpName,
          guest_name: rsvpName,
          email: rsvpEmail,
          phone: rsvpPhone,
          status: finalStatus,
          attendance: finalStatus,
          pax: guestCount,
          guests_count: guestCount,
          notes: rsvpNotes,
          message: rsvpNotes,
        }),
      });

      if (res.ok) {
        setRsvpSuccess(true);
        setHasSubmittedRsvp(true);
      }
    } catch (err) {
      console.error("RSVP error:", err);
    } finally {
      setRsvpSubmitting(false);
    }
  };

  // Wishes Form Submit
  const handleWishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishName.trim() || !wishMessage.trim()) return;
    setWishSubmitting(true);

    try {
      const activeProjectId = project?.id || "fc4a817c-0f4b-4f0a-8e92-574e2921d280";
      const res = await fetch("/api/wishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: activeProjectId,
          guest_id: guest?.id,
          name: wishName,
          message: wishMessage,
        }),
      });

      if (res.ok) {
        const newWish: DbWish = {
          id: Date.now().toString(),
          project_id: activeProjectId,
          name: wishName,
          message: wishMessage,
          is_approved: true,
          created_at: new Date().toISOString(),
        };
        setWishesList([newWish, ...wishesList]);
        setWishMessage("");
        setWishSuccess(true);
        setTimeout(() => setWishSuccess(false), 3000);
      }
    } catch (err) {
      console.error("Wish error:", err);
    } finally {
      setWishSubmitting(false);
    }
  };

  return (
    <div className={`relative w-full md:w-[42%] lg:w-[38%] ${isOpened ? "min-h-[100dvh] md:h-[100dvh] md:overflow-y-auto md:overflow-x-hidden" : "h-[100dvh] max-h-[100dvh] overflow-hidden overscroll-none touch-none"} bg-[#FFFDF3] text-neutral-900 border-l border-neutral-200 shadow-2xl flex-shrink-0 font-gaegu`}>
      {/* Audio Element */}
      <audio 
        ref={audioRef} 
        src={project?.music_url || "https://cdn.serastory.com/shared-assets/348905d0dfaa-bgm.mp3"} 
        loop 
        preload="auto" 
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      {/* Floating Music Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.12 }}
        whileTap={{ scale: 0.9 }}
        onClick={(e) => {
          e.stopPropagation();
          toggleMusic(e);
        }}
        className="fixed bottom-6 right-6 z-50 w-12 h-12 bg-white/95 backdrop-blur-md rounded-full shadow-lg border border-neutral-300 flex items-center justify-center text-neutral-900 transition-all hover:bg-[#6C1420] hover:text-white group cursor-pointer"
        title={isPlaying ? "Jeda Musik" : "Putar Musik"}
      >
        {isPlaying ? (
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
            className="text-xl inline-block select-none"
          >
            🎵
          </motion.span>
        ) : (
          <span className="flex items-center justify-center text-neutral-700 group-hover:text-white transition-colors">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <rect x="6" y="4" width="3.5" height="16" rx="1.2" />
              <rect x="14.5" y="4" width="3.5" height="16" rx="1.2" />
            </svg>
          </span>
        )}
      </motion.button>

      {/* Toast Notification */}
      <AnimatePresence>
        {copiedText && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-[#6C1420] text-white px-5 py-2.5 rounded-full shadow-2xl font-gaegu text-sm font-bold flex items-center gap-2 border border-white/20 select-none"
          >
            <span className="text-emerald-300">✓</span>
            <span>{copiedText} berhasil disalin!</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* COVER / WELCOME SCREEN (Overlay until user clicks Buka Undangan) */}
      <AnimatePresence>
        {!isOpened && (
          <motion.section
            id="cover-section"
            initial={{ opacity: 1, y: 0 }}
            exit={{ y: "-100%", opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.65, 0, 0.35, 1] }}
            className="fixed md:absolute inset-0 z-50 h-[100dvh] max-h-[100dvh] w-full flex flex-col justify-between items-center text-center px-4 sm:px-6 py-3 sm:py-4 overflow-hidden select-none bg-[#FFFDF3]"
          >
            {/* Top Text & Ribbon */}
            <div className="relative z-10 pt-1 space-y-0.5 shrink-0">
              <p className="font-beautylife text-2xl sm:text-3xl text-[#6C1420] leading-tight">
                you are invited to our wedding
              </p>
              <div className="flex justify-center py-0.5">
                <img
                  src={ASSETS.bowRibbon}
                  alt="Bow Ribbon"
                  className="w-14 sm:w-16 h-auto object-contain select-none pointer-events-none drop-shadow-sm"
                />
              </div>
              {/* Couple Name: Annisa & on line 1, Firman on line 2 (Matching Comp_1.mp4 Staggered Character Easy Scale) */}
              <AnimatedCoupleName
                bride={brideNickname}
                groom={groomNickname}
                isCover={true}
                className="text-[#6C1420] w-full px-2 sm:px-4 my-1 select-none"
                brideSize="text-[92px] sm:text-[104px]"
                ampSize="text-[60px] sm:text-[68px]"
                groomSize="text-[92px] sm:text-[104px]"
                line2NegativeMargin="-mt-3.5 sm:-mt-5"
              />
            </div>

            {/* Center: Couple Illustration */}
            <div className="relative z-10 my-auto flex-1 min-h-0 w-full max-w-sm flex flex-col items-center justify-center p-0 overflow-visible">
              {coverPhoto ? (
                <div className="relative flex-1 min-h-0 max-h-[40vh] aspect-[4/5] rounded-2xl overflow-hidden border-2 border-[#6C1420] shadow-xl bg-white p-1.5 flex items-center justify-center">
                  <img src={coverPhoto} alt="Cover Photo" className="w-full h-full object-cover rounded-xl" />
                </div>
              ) : (
                <motion.div
                  animate={{ y: [0, -4, 0] }}
                  transition={{ repeat: Infinity, duration: 3.5, ease: "easeInOut" }}
                  className="flex justify-center items-center w-full h-full"
                >
                  <img
                    src={ASSETS.couple}
                    alt="Illustrated Couple"
                    className="max-h-[36vh] sm:max-h-[40vh] w-full max-w-[340px] sm:max-w-[360px] h-auto object-contain select-none pointer-events-none drop-shadow-md"
                  />
                </motion.div>
              )}
            </div>

            {/* Bottom: Guest Greeting & Button */}
            <div className="relative z-10 w-full max-w-[290px] space-y-2 pb-2 shrink-0 mx-auto">
              <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-neutral-300 p-2.5 shadow-sm space-y-0.5">
                <p className="font-gaegu font-bold text-xs text-neutral-600 uppercase tracking-wider">
                  Kepada Yth. Bapak/Ibu/Saudara/i:
                </p>
                <p className="font-gaegu font-bold text-2xl sm:text-3xl text-[#6C1420] tracking-wide truncate">
                  {formatHonorific(guestName)}
                </p>
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={handleOpenInvitation}
                className="w-full py-3 px-6 bg-[#6C1420] hover:bg-[#58111A] text-white rounded-full font-gaegu font-bold text-xl tracking-wider uppercase shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>BUKA UNDANGAN</span>
              </motion.button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* MAIN INVITATION STRIP (Scrollable after opening) */}
      <div className="relative max-w-md mx-auto px-4 py-6 space-y-6 sm:space-y-8 z-10">

        {/* SECTION 1: HERO / COUPLE (Exact Match to Gambar 3) */}
        <motion.section 
          key={isOpened ? "section1-opened" : "section1-closed"}
          initial="hidden"
          {...(!isOpened
            ? { animate: "hidden" }
            : { whileInView: "visible", viewport: { once: false, amount: 0.15 } }
          )}
          variants={{
            hidden: { opacity: 0, scale: 0.92 },
            visible: {
              opacity: 1,
              scale: 1,
              transition: { duration: 0.65, delay: 0.1, ease: [0.16, 1, 0.3, 1] },
            },
          }}
          className="text-center space-y-1 pt-1"
        >
          <motion.p 
            variants={{
              hidden: { opacity: 0, y: -8 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.5, delay: 0.15 } },
            }}
            className="font-beautylife text-2xl sm:text-3xl text-[#6C1420] leading-tight"
          >
            you are invited to our wedding
          </motion.p>

          <motion.div 
            variants={{
              hidden: { opacity: 0, scale: 0.6 },
              visible: { opacity: 1, scale: 1, transition: { duration: 0.45, delay: 0.2 } },
            }}
            className="flex justify-center py-0.5"
          >
            <img 
              src={ASSETS.bowRibbon} 
              alt="Bow Ribbon" 
              className="w-14 sm:w-16 h-auto object-contain select-none pointer-events-none drop-shadow-sm" 
            />
          </motion.div>

          {/* Couple Name: Annisa & Firman (Matching Comp_1.mp4 Staggered Character Easy Scale & Date & Place font size) */}
          <AnimatedCoupleName
            bride={brideNickname}
            groom={groomNickname}
            isOpened={isOpened}
            delayChildren={0.25}
            className="text-[#6C1420] w-full px-2 sm:px-4 my-1 select-none"
            brideSize="text-[130px] sm:text-[148px] md:text-[160px]"
            ampSize="text-[84px] sm:text-[96px] md:text-[104px]"
            groomSize="text-[130px] sm:text-[148px] md:text-[160px]"
            line2NegativeMargin="-mt-6 sm:-mt-8 md:-mt-10"
          />

          {(cleanBrideFull || cleanGroomFull) && (
            <motion.p
              variants={{
                hidden: { opacity: 0, y: 10 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.5, delay: 0.3 } },
              }}
              className="font-gaegu font-bold text-base sm:text-lg text-[#6C1420]/80 tracking-wide -mt-2 sm:-mt-3"
            >
              {cleanBrideFull} &amp; {cleanGroomFull}
            </motion.p>
          )}

          <motion.div 
            variants={{
              hidden: { opacity: 0, y: 15 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] } },
            }}
            className="-mt-3 sm:-mt-4 flex justify-center"
          >
            <motion.img 
              animate={{ y: [0, -5, 0] }}
              transition={{ repeat: Infinity, duration: 3.8, ease: "easeInOut" }}
              src={ASSETS.couple} 
              alt="Illustrated Couple" 
              className="w-full max-w-[380px] sm:max-w-[400px] h-auto object-contain select-none pointer-events-none drop-shadow-md" 
            />
          </motion.div>
        </motion.section>

        {/* SECTION: THE BRIDE & GROOM PROFILES (Full names, parents & social) */}
        {(cleanBrideFull || cleanGroomFull || brideParentsText || groomParentsText) && (
          <motion.section 
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: false, amount: 0.15 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="text-center space-y-4 pt-2"
          >
            <div className="space-y-1.5 px-3">
              <p className="font-beautylife text-2xl sm:text-3xl text-[#6C1420] leading-tight">
                the happy couple
              </p>
              {religion === "islam" ? (
                <div className="space-y-1">
                  <p className="font-gaegu font-bold text-base sm:text-lg text-[#6C1420]">
                    Assalamu’alaikum Warahmatullahi Wabarakatuh
                  </p>
                  <p className="font-gaegu text-xs sm:text-sm text-[#6C1420]/80 max-w-xs mx-auto leading-relaxed">
                    Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan kami:
                  </p>
                </div>
              ) : (
                <p className="font-gaegu text-xs sm:text-sm text-[#6C1420]/80 max-w-xs mx-auto leading-relaxed">
                  Dengan penuh rasa syukur dan sukacita, kami mengundang Bapak/Ibu/Saudara/i untuk merayakan momen bahagia pernikahan kami:
                </p>
              )}
            </div>

            <div className="space-y-3.5 max-w-sm mx-auto pt-1 px-1">
              {/* Mempelai Wanita (Bride) */}
              <motion.div 
                whileHover={{ scale: 1.01 }}
                className="bg-white/90 backdrop-blur-sm border-2 border-[#6C1420] rounded-2xl p-4 sm:p-5 shadow-sm text-center space-y-2 relative"
              >
                <div className="space-y-1">
                  <span className="inline-block px-3 py-0.5 rounded-full bg-[#6C1420]/10 text-[#6C1420] font-gaegu font-bold text-xs uppercase tracking-wider">
                    Mempelai Wanita
                  </span>
                  {bridePhoto ? (
                    <div className="w-20 h-20 mx-auto my-2 rounded-full overflow-hidden border-2 border-[#6C1420] shadow-inner">
                      <img src={bridePhoto} alt={cleanBrideFull || brideNickname} className="w-full h-full object-cover" />
                    </div>
                  ) : null}
                  <h3 className="font-brawford text-2xl sm:text-3xl text-[#6C1420] leading-tight pt-1">
                    {cleanBrideFull || brideNickname}
                  </h3>
                  {brideParentsText && (
                    <p className="font-gaegu text-sm sm:text-base text-[#6C1420]/85 leading-snug pt-0.5">
                      {brideParentsText}
                    </p>
                  )}
                </div>

                {brideInstagram && (
                  <div className="pt-1 flex justify-center">
                    <a
                      href={`https://instagram.com/${brideInstagram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6C1420] text-white hover:bg-[#58111A] transition-colors text-xs font-gaegu font-bold tracking-wide shadow-sm"
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                      </svg>
                      <span>@{brideInstagram}</span>
                    </a>
                  </div>
                )}
              </motion.div>

              {/* Decorative separator */}
              <div className="flex items-center justify-center gap-3 py-0.5">
                <div className="h-[1.5px] w-12 bg-[#6C1420]/30 rounded-full" />
                <span className="font-brawford text-2xl text-[#6C1420]">&amp;</span>
                <div className="h-[1.5px] w-12 bg-[#6C1420]/30 rounded-full" />
              </div>

              {/* Mempelai Pria (Groom) */}
              <motion.div 
                whileHover={{ scale: 1.01 }}
                className="bg-white/90 backdrop-blur-sm border-2 border-[#6C1420] rounded-2xl p-4 sm:p-5 shadow-sm text-center space-y-2 relative"
              >
                <div className="space-y-1">
                  <span className="inline-block px-3 py-0.5 rounded-full bg-[#6C1420]/10 text-[#6C1420] font-gaegu font-bold text-xs uppercase tracking-wider">
                    Mempelai Pria
                  </span>
                  {groomPhoto ? (
                    <div className="w-20 h-20 mx-auto my-2 rounded-full overflow-hidden border-2 border-[#6C1420] shadow-inner">
                      <img src={groomPhoto} alt={cleanGroomFull || groomNickname} className="w-full h-full object-cover" />
                    </div>
                  ) : null}
                  <h3 className="font-brawford text-2xl sm:text-3xl text-[#6C1420] leading-tight pt-1">
                    {cleanGroomFull || groomNickname}
                  </h3>
                  {groomParentsText && (
                    <p className="font-gaegu text-sm sm:text-base text-[#6C1420]/85 leading-snug pt-0.5">
                      {groomParentsText}
                    </p>
                  )}
                </div>

                {groomInstagram && (
                  <div className="pt-1 flex justify-center">
                    <a
                      href={`https://instagram.com/${groomInstagram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6C1420] text-white hover:bg-[#58111A] transition-colors text-xs font-gaegu font-bold tracking-wide shadow-sm"
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                      </svg>
                      <span>@{groomInstagram}</span>
                    </a>
                  </div>
                )}
              </motion.div>
            </div>
          </motion.section>
        )}

        {/* SECTION 2: DATE & PLACE (Easy Scale) */}
        <motion.section 
          initial={{ opacity: 0, scale: 0.88 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: false, amount: 0.15 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="text-center space-y-4 pt-1 sm:pt-2"
        >
          <p className="font-beautylife text-2xl sm:text-3xl text-[#6C1420] leading-tight">
            the details of our big day
          </p>

          <div className="flex justify-center">
            <AnimatedTitle
              type="datePlace"
              alt="DATE & PLACE"
              className="w-56 sm:w-64"
              fallbackSrc={ASSETS.titleDatePlace}
            />
          </div>

          <div className="space-y-4 pt-2">
            {/* Calendar with dynamic day in heart & Month Year below */}
            <div className="relative w-48 sm:w-56 aspect-[1918/2258] mx-auto select-none">
              <img 
                src={ASSETS.calendarIcon} 
                alt={`${calendarDay} ${calendarMonthYear} Calendar`} 
                className="w-full h-full object-contain pointer-events-none drop-shadow-sm" 
              />
              {/* Inside Heart: day */}
              <div className="absolute top-[49%] left-[50%] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
                <span className="font-beautylife text-5xl sm:text-6xl text-[#014F2E] font-bold tracking-tight">
                  {calendarDay}
                </span>
              </div>
              {/* Under Heart: Month Year */}
              <div className="absolute bottom-[16%] left-[50%] -translate-x-1/2 text-center pointer-events-none w-full">
                <span className="font-beautylife text-xl sm:text-2xl text-[#014F2E] font-bold block leading-tight tracking-wide">
                  {calendarMonthYear}
                </span>
              </div>
            </div>

            {/* Events Section (Supports multiple events / addresses) */}
            {events && events.length > 1 ? (
              <div className="space-y-4 pt-3 max-w-sm mx-auto">
                {events.map((evt: any, idx: number) => {
                  const evtTitle = getEventTitle(evt, idx);
                  const evtDate = formatDateDisplay(evt.event_date || weddingDateRaw);
                  const evtTime = evt.event_time ? formatEventTimeDisplay(evt.event_time, evt.end_time) : formattedTime;
                  const evtVenue = evt.venue_name || venueName;
                  const evtAddr = evt.venue_address || "";
                  const evtMaps = evt.venue_maps_url || mapsUrl;
                  const isDifferentDate = evt.event_date && weddingDateRaw && evt.event_date.split("T")[0] !== weddingDateRaw.split("T")[0];

                  return (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: false, amount: 0.2 }}
                      transition={{ duration: 0.5, delay: idx * 0.1 }}
                      className="bg-white/80 backdrop-blur-sm p-4 sm:p-5 rounded-3xl border border-[#6C1420]/20 shadow-sm space-y-3 text-center"
                    >
                      <div className="inline-block px-4 py-1 bg-[#6C1420] text-white rounded-full text-sm font-gaegu font-bold tracking-wider uppercase shadow-xs">
                        {evtTitle}
                      </div>

                      <div className="space-y-2 text-[#6C1420]">
                        {isDifferentDate && (
                          <div className="flex items-center justify-center gap-2">
                            <svg className="w-4 h-4 text-[#6C1420]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span className="font-gaegu text-xl sm:text-2xl font-bold tracking-wide">{evtDate}</span>
                          </div>
                        )}

                        <div className="flex items-center justify-center gap-2">
                          <img src={ASSETS.clockIcon} alt="Clock" className="w-5 sm:w-6 h-auto object-contain" />
                          <span className="font-gaegu text-xl sm:text-2xl font-bold tracking-wide">
                            {evtTime}
                          </span>
                        </div>

                        <div className="flex flex-col items-center justify-center gap-0.5">
                          <div className="flex items-center justify-center gap-2">
                            <img src={ASSETS.pinIcon} alt="Pin" className="w-5 sm:w-6 h-auto object-contain shrink-0" />
                            <span className="font-gaegu text-xl sm:text-2xl font-bold tracking-wide uppercase text-center leading-tight">
                              {evtVenue}
                            </span>
                          </div>
                          {evtAddr && (
                            <p className="text-sm font-gaegu font-bold text-[#6C1420]/80 text-center px-2 mt-1 leading-snug">
                              {evtAddr}
                            </p>
                          )}
                        </div>
                      </div>

                      {evtMaps && (
                        <div className="pt-1 flex justify-center">
                          <motion.a
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            href={evtMaps}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block transition-transform cursor-pointer"
                            onClick={(e) => { e.stopPropagation(); window.open(evtMaps, "_blank", "noopener,noreferrer"); }}
                          >
                            <img src={ASSETS.openMapBtn} alt="Buka Google Maps" className="h-10 sm:h-11 w-auto object-contain drop-shadow-sm" />
                          </motion.a>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3 pt-1 text-center">
                <div className="flex flex-col items-center justify-center gap-2 pt-1">
                  <div className="flex items-center justify-center gap-2">
                    <img src={ASSETS.clockIcon} alt="Clock" className="w-5 sm:w-6 h-auto object-contain" />
                    <span className="font-gaegu font-bold text-2xl sm:text-3xl text-[#6C1420] tracking-wide">
                      {formattedTime}
                    </span>
                  </div>
                  <div className="flex flex-col items-center justify-center gap-1">
                    <div className="flex items-center justify-center gap-2">
                      <img src={ASSETS.pinIcon} alt="Pin" className="w-5 sm:w-6 h-auto object-contain shrink-0" />
                      <span className="font-gaegu font-bold text-2xl sm:text-3xl text-[#6C1420] tracking-wide uppercase text-center leading-tight">
                        {venueName}
                      </span>
                    </div>
                    {venueAddress && (
                      <p className="text-sm font-gaegu font-bold text-[#6C1420]/80 text-center max-w-xs px-4 mt-0.5 leading-snug">
                        {venueAddress}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex justify-center pt-1">
                  <motion.a
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block transition-transform cursor-pointer"
                    onClick={(e) => { e.stopPropagation(); window.open(mapsUrl, "_blank", "noopener,noreferrer"); }}
                  >
                    <img src={ASSETS.openMapBtn} alt="Buka Google Maps" className="h-10 sm:h-12 w-auto object-contain drop-shadow-sm" />
                  </motion.a>
                </div>
              </div>
            )}

            {/* Countdown Timer */}
            <div className="pt-3 pb-1">
              <div className="grid grid-cols-4 gap-2 sm:gap-3 max-w-[320px] sm:max-w-sm mx-auto">
                {[
                  { label: "Days", value: timeLeft.days },
                  { label: "Hours", value: timeLeft.hours },
                  { label: "Minutes", value: timeLeft.minutes },
                  { label: "Seconds", value: timeLeft.seconds },
                ].map((item, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 15 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.2 }}
                    transition={{ duration: 0.5, delay: idx * 0.1 }}
                    className="flex flex-col items-center justify-center p-2 sm:p-2.5 bg-white/90 backdrop-blur-sm border-2 border-[#6C1420] rounded-2xl shadow-sm"
                  >
                    <div className="font-gaegu font-bold text-2xl sm:text-3xl text-[#6C1420] leading-none tabular-nums">
                      {String(item.value).padStart(2, "0")}
                    </div>
                    <div className="font-gaegu text-[11px] sm:text-xs font-bold text-[#6C1420]/75 uppercase tracking-wider mt-0.5">
                      {item.label}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        {/* SECTION 3: OUR STORY (Milestones & Stories in Gaegu font, Center line as clean vector wavy line) */}
        <motion.section 
          initial={{ opacity: 0, scale: 0.88 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: false, amount: 0.15 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="text-center space-y-4 pt-4"
        >
          <p className="font-beautylife text-2xl sm:text-3xl text-[#6C1420] leading-tight px-4">
            a journey of a thousand miles begins with a single step.
          </p>

          <div className="flex justify-center">
            <AnimatedTitle
              type="ourStory"
              alt="OUR STORY"
              className="w-56 sm:w-64"
              fallbackSrc={ASSETS.titleOurStory}
            />
          </div>

          <div className="relative max-w-sm mx-auto pt-6 pb-2">
            {/* Center Wavy Serpentine Vector Line with Arrow */}
            <div className="absolute top-4 bottom-4 left-1/2 -translate-x-1/2 w-8 pointer-events-none z-0 flex justify-center">
              <svg 
                viewBox="0 0 32 600" 
                fill="none" 
                preserveAspectRatio="none" 
                className="w-full h-full stroke-[#6C1420] opacity-80"
              >
                <path 
                  d="M16,0 C28,80 4,160 16,240 C28,320 4,400 16,480 C24,530 16,570 16,588" 
                  strokeWidth="2.5" 
                  strokeLinecap="round" 
                />
                <polygon 
                  points="16,598 11,584 21,584" 
                  fill="#6C1420" 
                />
              </svg>
            </div>

            <div className="space-y-12 relative z-10">
              {stories.map((item: any, idx: number) => {
                const isEven = idx % 2 === 1;
                const timelineIcons = [
                  ASSETS.timelineBouquet,
                  ASSETS.timelineRingBox,
                  ASSETS.timelineHands
                ];
                const iconSrc = item.icon || timelineIcons[idx % timelineIcons.length];

                return (
                  <motion.div 
                    key={idx} 
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.2 }}
                    transition={{ duration: 0.5, delay: idx * 0.12 }}
                    className="flex items-center justify-between gap-4"
                  >
                    {/* Left Column */}
                    <div className="w-[45%] text-right pr-2">
                      {!isEven ? (
                        <div className="space-y-1">
                          <h4 className="font-gaegu font-bold text-lg text-[#6C1420] leading-tight">
                            {item.title}
                          </h4>
                          <p className="font-gaegu text-sm text-[#6C1420] leading-relaxed">
                            {item.story || item.desc || item.description}
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col items-end">
                          <img src={iconSrc} alt="Milestone Icon" className="w-14 h-14 object-contain" />
                          <span className="font-erabura text-3xl sm:text-4xl font-bold text-[#014F2E] block tracking-wide mt-1">
                            {item.year}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="w-[10%] shrink-0"></div>

                    {/* Right Column */}
                    <div className="w-[45%] text-left pl-2">
                      {isEven ? (
                        <div className="space-y-1">
                          <h4 className="font-gaegu font-bold text-lg text-[#6C1420] leading-tight">
                            {item.title}
                          </h4>
                          <p className="font-gaegu text-sm text-[#6C1420] leading-relaxed">
                            {item.story || item.desc || item.description}
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col items-start">
                          <img src={iconSrc} alt="Milestone Icon" className="w-14 h-14 object-contain" />
                          <span className="font-erabura text-3xl sm:text-4xl font-bold text-[#014F2E] block tracking-wide mt-1">
                            {item.year}
                          </span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.section>

        {/* SECTION 4: DRESS CODE (Only rendered when enabled in project) */}
        {hasDresscode && (
          <motion.section 
            initial={{ opacity: 0, scale: 0.88 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: false, amount: 0.15 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="text-center space-y-4 pt-4"
          >
            <p className="font-beautylife text-lg sm:text-xl text-[#6C1420] leading-tight max-w-xs mx-auto px-2">
              to maintain the harmony of our wedding theme, we kindly request our guests to wear
            </p>

            <div className="flex justify-center">
              <AnimatedTitle
                type="dressCode"
                alt="DRESS CODE"
                className="w-56 sm:w-64"
                fallbackSrc={ASSETS.titleDressCode}
              />
            </div>

            <div className="flex justify-center pt-2">
              <img 
                src={ASSETS.dressCodeAttire} 
                alt="Formal Attire" 
                className="w-48 sm:w-56 h-auto object-contain select-none drop-shadow-sm" 
              />
            </div>

            {(dresscodeLabel || dresscodeColors.length > 0) && (
              <div className="pt-1 space-y-2">
                {dresscodeLabel && (
                  <p className="font-gaegu font-bold text-xl text-[#6C1420] tracking-wide">
                    {dresscodeLabel}
                  </p>
                )}
                {dresscodeColors.length > 0 && (
                  <div className="flex items-center justify-center gap-4">
                    {dresscodeColors.map((c, i) => (
                      <div
                        key={i}
                        className="w-8 h-8 rounded-full shadow-md border border-neutral-300"
                        style={{ backgroundColor: c.hex }}
                        title={c.name || c.hex}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.section>
        )}

        {/* SECTION 5: WEDDING GIFT (HankRnd Black for Cards & Gaegu for #Note, Easy Scale) */}
        {isCashlessEnabled && paymentAccounts.length > 0 && (
          <motion.section 
            initial={{ opacity: 0, scale: 0.88 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: false, amount: 0.15 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="text-center space-y-4 pt-4"
          >
            <p className="font-beautylife text-base sm:text-lg text-[#6C1420] leading-relaxed max-w-sm mx-auto px-4">
              your presence is the greatest gift of all. However, if you are unable to attend and would like to send us your wishes in the form of a gift, please use the account details below:
            </p>

            <div className="flex justify-center">
              <AnimatedTitle
                type="weddingGift"
                alt="WEDDING GIFT"
                className="w-64 sm:w-72"
                fallbackSrc={ASSETS.titleWeddingGift}
              />
            </div>

            <div className="space-y-4 max-w-[300px] sm:max-w-[320px] mx-auto pt-2">
              {paymentAccounts.map((acc: any, idx: number) => {
                const bankName = (acc.bank || acc.provider || acc.bank_name || "BCA").toUpperCase();
                const accNum = acc.account_number || "";
                const ownerName = acc.account_name || acc.owner_name || (idx === 0 ? brideFull : groomFull);
                const nick = acc.nickname || (idx === 0 ? brideFull : groomFull);

                return (
                  <motion.div 
                    key={idx}
                    whileHover={{ scale: 1.02 }}
                    className="bg-[#6C1420] text-white p-5 rounded-2xl shadow-lg relative text-left overflow-hidden border border-[#58111A]"
                  >
                    <div className="flex justify-between items-start">
                      <span className="font-hankrnd text-2xl tracking-wider text-[#F2F2F2]">{bankName}</span>
                      <div className="w-10 h-8 rounded-md bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 border border-amber-200/80 shadow-inner flex items-center justify-center opacity-95">
                        <div className="w-7 h-5 border border-amber-600/40 rounded grid grid-cols-2"></div>
                      </div>
                    </div>
                    <div className="mt-6 space-y-0.5">
                      <p className="font-hankrnd text-lg tracking-wider uppercase text-[#F2F2F2]">{ownerName}</p>
                      <p className="font-hankrnd text-xl tracking-widest text-[#F2F2F2]">{accNum}</p>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => copyToClipboard(accNum, `${bankName} ${nick}`)}
                      className="mt-3 w-full py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-gaegu font-bold tracking-wider uppercase transition-colors cursor-pointer"
                    >
                      SALIN REKENING
                    </button>
                  </motion.div>
                );
              })}
            </div>

            {/* Note in Gaegu font */}
            <div className="text-center font-gaegu text-[#C82127] space-y-0.5 pt-3 max-w-xs mx-auto">
              <p className="text-lg font-bold">#Note:</p>
              <p className="text-xs font-bold leading-snug">Before making Transfer/Shipment, please note:</p>
              <p className="text-xs font-bold leading-snug">- Bank Name, Recipient Name are already in accordance with the couple&apos;s names</p>
              <p className="text-xs font-bold leading-snug">- Confirm the gift shipment via personal chat to the couple</p>
            </div>
          </motion.section>
        )}

        {/* SECTION 6: UNIFIED RSVP & ATTENDANCE (Easy Scale) */}
        <motion.section 
          initial={{ opacity: 0, scale: 0.88 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: false, amount: 0.15 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="text-center space-y-4 pt-4"
        >
          <p className="font-beautylife text-2xl sm:text-3xl text-[#6C1420] leading-tight px-4">
            kindly let us know if you can join us
          </p>

          <div className="flex justify-center">
            <AnimatedTitle
              type="rsvp"
              alt="RSVP"
              className="w-56 sm:w-64"
              fallbackSrc={ASSETS.titleRsvp}
            />
          </div>

          {/* GAMBAR 1: RSVP Card with WILL YOU BE THERE inside & Banquet Dinner Table */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="relative max-w-[340px] sm:max-w-[380px] mx-auto select-none rounded-[28px] overflow-hidden bg-white/70 border border-[#6C1420]/25 shadow-xs pt-5 pb-0 mb-4"
          >
            {/* WILL YOU BE THERE? inside Gambar 1 */}
            <div className="text-center space-y-2.5 px-4 mb-2">
              <h3 className="font-gaegu text-[#6C1420] text-3xl font-bold tracking-wider">
                WILL YOU BE THERE?
              </h3>
              <div className="inline-flex flex-col items-start font-gaegu text-xl font-bold text-[#6C1420] space-y-2">
                <button 
                  type="button"
                  onClick={() => {
                    if (hasSubmittedRsvp) return;
                    setWillBeThere("yes");
                    setRsvpStatus("attending");
                  }}
                  disabled={hasSubmittedRsvp}
                  className="flex items-center gap-3 cursor-pointer group"
                >
                  <div className="w-5 h-5 rounded border-2 border-[#6C1420] flex items-center justify-center bg-white shadow-xs">
                    {willBeThere === "yes" && (
                      <span className="text-[#C82127] font-bold text-lg leading-none">✓</span>
                    )}
                  </div>
                  <span className="group-hover:opacity-80 transition-opacity">Yes!</span>
                </button>
                <button 
                  type="button"
                  onClick={() => {
                    if (hasSubmittedRsvp) return;
                    setWillBeThere("no");
                    setRsvpStatus("not_attending");
                  }}
                  disabled={hasSubmittedRsvp}
                  className="flex items-center gap-3 cursor-pointer group"
                >
                  <div className="w-5 h-5 rounded border-2 border-[#6C1420] flex items-center justify-center bg-white shadow-xs">
                    {willBeThere === "no" && (
                      <span className="text-[#C82127] font-bold text-lg leading-none">✓</span>
                    )}
                  </div>
                  <span className="group-hover:opacity-80 transition-opacity">Sorry, cant make it</span>
                </button>
              </div>
            </div>

            {/* Banquet Dinner Table (10-24.png) as the base illustration of Gambar 1 */}
            <div className="w-full flex justify-center px-1">
              <img 
                src={ASSETS.tableBanquet} 
                alt="Banquet Dinner Table" 
                className="w-full h-auto object-contain pointer-events-none drop-shadow-xs" 
              />
            </div>
          </motion.div>

          {hasSubmittedRsvp ? (
            <div className="bg-white/95 border-2 border-[#6C1420] rounded-3xl p-6 shadow-sm max-w-sm mx-auto text-center space-y-3.5 my-2">
              <div className="w-12 h-12 bg-emerald-50 border-2 border-emerald-500 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
                ✓
              </div>
              <h4 className="font-gaegu font-bold text-2xl text-neutral-900 leading-tight">
                Konfirmasi Kehadiran Tersimpan
              </h4>
              <p className="font-gaegu text-sm text-neutral-600">
                Halo <strong>{rsvpName || guestName}</strong>, konfirmasi kehadiran Anda telah tercatat. Terima kasih!
              </p>
            </div>
          ) : (
            <form onSubmit={handleRsvpSubmit} className="space-y-4 pt-2 text-left max-w-sm mx-auto">
              {/* Field 1: Guest Identity */}
              <div>
                <label className="block text-base font-gaegu font-bold text-[#6C1420] mb-1 ml-2">
                  Guest Identity
                </label>
                <div className="relative w-full h-[52px] flex items-center">
                  <img src={ASSETS.inputBorder} alt="" className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none" />
                  <input
                    type="text"
                    required
                    value={isGuestLocked ? guestName : rsvpName}
                    onChange={(e) => {
                      if (!isGuestLocked) setRsvpName(e.target.value);
                    }}
                    readOnly={isGuestLocked}
                    placeholder="Guest Name"
                    className="relative z-10 w-full h-full bg-transparent px-6 font-gaegu font-bold text-base text-[#6C1420] placeholder:text-[#5B5B5B] focus:outline-none"
                  />
                </div>
              </div>

              {/* Field 2: Email Address */}
              <div>
                <label className="block text-base font-gaegu font-bold text-[#6C1420] mb-1 ml-2">
                  Email Address
                </label>
                <div className="relative w-full h-[52px] flex items-center">
                  <img src={ASSETS.inputBorder} alt="" className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none" />
                  <input
                    type="email"
                    value={rsvpEmail}
                    onChange={(e) => setRsvpEmail(e.target.value)}
                    placeholder="To Receive your digital invitation"
                    className="relative z-10 w-full h-full bg-transparent px-6 font-gaegu font-bold text-base text-[#6C1420] placeholder:text-[#5B5B5B] focus:outline-none"
                  />
                </div>
              </div>

              {/* Field 3: WhatsApp Number */}
              <div>
                <label className="block text-base font-gaegu font-bold text-[#6C1420] mb-1 ml-2">
                  WhatsApp Number
                </label>
                <div className="relative w-full h-[52px] flex items-center">
                  <img src={ASSETS.inputBorder} alt="" className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none" />
                  <input
                    type="tel"
                    value={rsvpPhone}
                    onChange={(e) => setRsvpPhone(e.target.value)}
                    placeholder="Example: 081955562"
                    className="relative z-10 w-full h-full bg-transparent px-6 font-gaegu font-bold text-base text-[#6C1420] placeholder:text-[#5B5B5B] focus:outline-none"
                  />
                </div>
              </div>

              {/* Field 4: Confirmation */}
              <div>
                <label className="block text-base font-gaegu font-bold text-[#6C1420] mb-1 ml-2">
                  Confirmation
                </label>
                <div className="relative w-full h-[52px] flex items-center">
                  <img src={ASSETS.inputBorder} alt="" className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none" />
                  <select
                    value={rsvpStatus}
                    onChange={(e) => {
                      setRsvpStatus(e.target.value);
                      setWillBeThere(e.target.value === "attending" ? "yes" : "no");
                    }}
                    className="relative z-10 w-full h-full bg-transparent appearance-none pl-6 pr-10 font-gaegu text-base font-bold text-[#6C1420] focus:outline-none cursor-pointer"
                  >
                    <option value="attending" className="bg-white text-neutral-900 font-gaegu">Hadir (Attend)</option>
                    <option value="not_attending" className="bg-white text-neutral-900 font-gaegu">Tidak Hadir (Decline)</option>
                  </select>
                  <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-[#6C1420] text-xs font-bold">
                    ▼
                  </div>
                </div>
              </div>

              {/* Field 5: Total Persons */}
              <div>
                <label className="block text-base font-gaegu font-bold text-[#6C1420] mb-1 ml-2">
                  Total Persons
                </label>
                <div className="relative w-full h-[52px] flex items-center justify-between px-6">
                  <img src={ASSETS.inputBorder} alt="" className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none" />
                  <button
                    type="button"
                    onClick={() => setGuestCount(Math.max(1, guestCount - 1))}
                    className="relative z-10 w-8 h-8 rounded-full text-2xl font-bold font-gaegu text-[#6C1420] hover:bg-[#6C1420]/10 flex items-center justify-center transition-colors cursor-pointer select-none"
                  >
                    -
                  </button>
                  <span className="relative z-10 font-gaegu font-bold text-lg text-[#6C1420] tracking-wider select-none">
                    {guestCount} {guestCount > 1 ? "GUESTS" : "GUEST"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGuestCount(Math.min(10, guestCount + 1))}
                    className="relative z-10 w-8 h-8 rounded-full text-2xl font-bold font-gaegu text-[#6C1420] hover:bg-[#6C1420]/10 flex items-center justify-center transition-colors cursor-pointer select-none"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Submit Button using Asset 10-21.png */}
              <div className="pt-3 flex justify-center">
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  disabled={rsvpSubmitting}
                  className="relative w-full max-w-[320px] mx-auto h-[52px] block transition-transform cursor-pointer drop-shadow-md disabled:opacity-60"
                >
                  <img src={ASSETS.btnConfirmPresence} alt="CONFIRM PRESENCE" className="w-full h-full object-contain" />
                </motion.button>
              </div>

              {rsvpSuccess && (
                <div className="text-center text-xs font-gaegu font-bold text-emerald-600 bg-emerald-50 py-2 rounded-xl border border-emerald-200 mt-2">
                  Terima kasih! Konfirmasi kehadiran Anda telah tersimpan.
                </div>
              )}
            </form>
          )}
        </motion.section>

        {/* SECTION 7: BLESSINGS & ATTENDANCE (Easy Scale) */}
        <motion.section 
          initial={{ opacity: 0, scale: 0.88 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: false, amount: 0.15 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="text-center space-y-4 pt-4"
        >
          <p className="font-beautylife text-2xl sm:text-3xl text-[#6C1420] leading-tight px-4">
            leave your warmest words for the beginning of our new chapter.
          </p>

          <div className="flex justify-center">
            <AnimatedTitle
              type="blessings"
              alt="BLESSINGS"
              className="w-60 sm:w-68"
              fallbackSrc={ASSETS.titleBlessings}
            />
          </div>

          <form onSubmit={handleWishSubmit} className="space-y-4 pt-2 text-left max-w-sm mx-auto">
            {/* Name Input */}
            <div>
              <label className="block text-base font-gaegu font-bold text-[#6C1420] mb-1 ml-2">
                Name
              </label>
              <div className="relative w-full h-[52px] flex items-center">
                <img src={ASSETS.inputBorder} alt="" className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none" />
                <input
                  type="text"
                  required
                  value={wishName}
                  onChange={(e) => setWishName(e.target.value)}
                  placeholder="Your Name"
                  className="relative z-10 w-full h-full bg-transparent px-6 font-gaegu font-bold text-base text-[#6C1420] placeholder:text-[#5B5B5B] focus:outline-none"
                />
              </div>
            </div>

            {/* Prayers & Wishes inside Speech Bubble 10-23.png */}
            <div>
              <label className="block text-base font-gaegu font-bold text-[#6C1420] mb-1 ml-2">
                Prayers &amp; Wishes
              </label>
              <div className="relative w-full max-w-[340px] mx-auto aspect-[4437/2717] flex items-center justify-center p-6">
                <img src={ASSETS.bubbleContainer} alt="" className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none" />
                <textarea
                  required
                  value={wishMessage}
                  onChange={(e) => setWishMessage(e.target.value)}
                  placeholder="Write your warmest wishes for the bride & groom..."
                  className="relative z-10 w-[82%] h-[68%] bg-transparent font-gaegu text-base text-[#6C1420] placeholder:text-[#6C1420]/50 focus:outline-none resize-none leading-relaxed text-center flex items-center justify-center pt-4"
                />
              </div>
            </div>

            {/* Submit Button using Asset 10-22.png */}
            <div className="pt-2 flex justify-center">
              <motion.button
                type="submit"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                disabled={wishSubmitting}
                className="relative w-full max-w-[320px] mx-auto h-[52px] block transition-transform cursor-pointer drop-shadow-md disabled:opacity-60"
              >
                <img src={ASSETS.btnSubmitBlessing} alt="SUBMIT BLESSING" className="w-full h-full object-contain" />
              </motion.button>
            </div>

            {wishSuccess && (
              <div className="text-center text-xs font-gaegu font-bold text-emerald-600 bg-emerald-50 py-2 rounded-xl border border-emerald-200 mt-2">
                Terima kasih atas doa dan ucapan hangatnya!
              </div>
            )}
          </form>

          {/* Wishes List */}
          <div className="pt-6 space-y-3 max-w-sm mx-auto text-left">
            <div className="flex items-center justify-between px-2">
              <motion.span 
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: false, amount: 0.2 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="font-gaegu text-base font-bold text-[#6C1420] uppercase tracking-widest inline-block"
              >
                Wishes Wall ({wishesList.length})
              </motion.span>
              <span className="text-[#6C1420] font-bold text-sm">♥ with love</span>
            </div>

            <div className="space-y-3.5 max-h-[460px] overflow-y-auto p-1.5 pb-6 scrollbar-thin scrollbar-thumb-neutral-300 scrollbar-track-transparent">
              {wishesList.map((w, idx) => (
                <div
                  key={w.id || idx}
                  className="bg-white/90 border-2 border-[#6C1420]/25 rounded-2xl p-4 shadow-sm relative transition-all"
                >
                  <h5 className="font-gaegu font-bold text-base text-[#6C1420] mb-0.5">
                    {w.name}
                  </h5>
                  <p className="font-gaegu text-sm text-[#6C1420]/80 leading-relaxed">
                    {w.message}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* FOOTER */}
        <footer className="text-center space-y-2 pt-6 pb-6 border-t border-[#6C1420]/20">
          <p className="text-[#6C1420] font-bold">
            <span className="font-brawford text-3xl">{brideNickname}</span>
            <span className="font-brawford text-xl mx-2 font-normal">&amp;</span>
            <span className="font-brawford text-3xl">{groomNickname}</span>
          </p>
          <p className="font-gaegu text-sm text-[#6C1420]/70 tracking-wider">
            Thank you for being part of our special love story.
          </p>
          <div className="pt-1">
            <a 
              href="https://www.serastory.com" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-xs font-gaegu font-bold text-[#6C1420]/50 hover:text-[#6C1420] transition-colors uppercase tracking-widest"
            >
              Crafted with ♥ by SERA STORY
            </a>
          </div>
        </footer>

      </div>
    </div>
  );
}
