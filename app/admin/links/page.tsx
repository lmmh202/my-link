"use client";

import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import {
  collection,
  addDoc,
  deleteDoc,
  updateDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  Check,
  X,
  AlertCircle,
  Sparkles,
  Link2,
  ChevronRight,
  User as UserIcon,
  Copy,
  GripVertical,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Spinner } from "@/components/ui/spinner";

interface LinkItem {
  id: string;
  linkTitle: string;
  targetUrl: string;
  clickCount: number;
  createdAt?: any;
  order: number;
}

interface UserProfile {
  userId: string;
  displayName: string;
  bioText: string;
  profileImageUrl: string;
  username: string;
}

// Sortable link card component
function SortableLinkCard({
  link,
  isEditing,
  isDeleting,
  editTitleInput,
  editUrlInput,
  editError,
  savingId,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDeleteLink,
  onEditTitleChange,
  onEditUrlChange,
}: {
  link: LinkItem;
  isEditing: boolean;
  isDeleting: boolean;
  editTitleInput: string;
  editUrlInput: string;
  editError: string | null;
  savingId: string | null;
  onStartEdit: (link: LinkItem) => void;
  onCancelEdit: () => void;
  onSaveEdit: (id: string) => void;
  onDeleteLink: (id: string) => void;
  onEditTitleChange: (val: string) => void;
  onEditUrlChange: (val: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: link.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={`group relative bg-zinc-900/60 backdrop-blur-xl border rounded-2xl p-5 shadow-sm transition-all duration-300 text-zinc-100 ring-0 ${
        isDragging
          ? "opacity-50 scale-[1.02] shadow-xl border-emerald-500/30 z-50"
          : isEditing
            ? "border-emerald-500/50 ring-1 ring-emerald-500/20"
            : "border-zinc-800/80 hover:border-zinc-700/60 hover:shadow-md hover:-translate-y-0.5"
      }`}
    >
      {isEditing ? (
        /* Inline Edit Mode */
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
            <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              링크 편집 중
            </span>
            <Button
              onClick={onCancelEdit}
              variant="ghost"
              size="icon"
              className="p-1 w-6 h-6 rounded-md text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-semibold text-zinc-400">제목</Label>
              <Input
                type="text"
                value={editTitleInput}
                onChange={(e) => onEditTitleChange(e.target.value)}
                className="w-full h-10 px-3.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500/50 animate-none"
                placeholder="링크 제목"
                disabled={savingId === link.id}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-semibold text-zinc-400">URL</Label>
              <Input
                type="text"
                value={editUrlInput}
                onChange={(e) => onEditUrlChange(e.target.value)}
                className="w-full h-10 px-3.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500/50 animate-none"
                placeholder="https://..."
                disabled={savingId === link.id}
              />
            </div>
          </div>

          {editError && (
            <Alert variant="destructive" className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/20 rounded-lg p-2.5 text-rose-400 text-xs leading-none">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <AlertDescription>{editError}</AlertDescription>
            </Alert>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              onClick={onCancelEdit}
              variant="outline"
              className="h-8 px-3 rounded-lg bg-zinc-800 text-zinc-300 text-xs font-semibold hover:bg-zinc-700 hover:text-white transition-colors border-zinc-700"
              disabled={savingId === link.id}
            >
              취소
            </Button>
            <Button
              type="button"
              onClick={() => onSaveEdit(link.id)}
              className="h-8 px-3 rounded-lg bg-emerald-500 text-zinc-950 hover:text-zinc-950 text-xs font-bold hover:bg-emerald-400 transition-colors flex items-center gap-1.5 border-none"
              disabled={savingId === link.id}
            >
              {savingId === link.id ? (
                <Spinner className="w-3 h-3 text-zinc-950" />
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>저장</span>
                </>
              )}
            </Button>
          </div>
        </div>
      ) : (
        /* Display Mode */
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 overflow-hidden">
            {/* Drag Handle */}
            <button
              {...attributes}
              {...listeners}
              className="touch-none p-1 -ml-1 rounded-lg text-zinc-600 hover:text-zinc-400 hover:bg-zinc-800/50 cursor-grab active:cursor-grabbing transition-colors shrink-0"
              title="드래그하여 순서 변경"
            >
              <GripVertical className="w-4 h-4" />
            </button>

            {/* Left Decorative Link Icon */}
            <div className="w-10 h-10 rounded-xl bg-zinc-950 flex items-center justify-center border border-zinc-800/80 group-hover:border-zinc-700/80 transition-all shrink-0">
              <Link2 className="w-4 h-4 text-emerald-400/80 group-hover:text-emerald-400 transition-colors" />
            </div>

            <div className="overflow-hidden space-y-1.5 text-left">
              <h4 className="font-bold text-sm text-zinc-200 group-hover:text-white transition-colors truncate">
                {link.linkTitle}
              </h4>
              <p className="text-[11px] text-zinc-500 group-hover:text-zinc-400 transition-colors truncate flex items-center gap-1">
                {link.targetUrl}
                <ChevronRight className="w-3 h-3 text-zinc-600" />
              </p>
              
              {/* Click stats badge */}
              <Badge variant="outline" className="inline-flex items-center gap-1 px-1.5 py-0.5 h-auto rounded bg-zinc-850 text-[10px] text-zinc-400 border border-zinc-800 font-medium hover:bg-zinc-850">
                <span>클릭 수:</span>
                <span className="text-emerald-400 font-bold">{link.clickCount || 0}</span>
              </Badge>
            </div>
          </div>

          {/* Right Buttons Actions */}
          <div className="flex items-center gap-1 shrink-0 opacity-85 group-hover:opacity-100 transition-opacity">
            {/* Visit Link */}
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="p-2 w-9 h-9 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 transition-colors"
              title="링크 열기"
            >
              <a
                href={link.targetUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </Button>
            
            {/* Edit Link */}
            <Button
              onClick={() => onStartEdit(link)}
              variant="ghost"
              size="icon"
              className="p-2 w-9 h-9 rounded-lg text-zinc-500 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
              title="링크 수정"
            >
              <Edit3 className="w-4 h-4" />
            </Button>

            {/* Delete Link */}
            <Button
              onClick={() => onDeleteLink(link.id)}
              disabled={isDeleting}
              variant="ghost"
              size="icon"
              className="p-2 w-9 h-9 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
              title="링크 삭제"
            >
              {isDeleting ? (
                <Spinner className="w-4 h-4 text-rose-400" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function AdminLinksPage() {
  const { user, loading: authLoading } = useAuth();
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Profile states
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // Edit states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitleInput, setEditTitleInput] = useState("");
  const [editUrlInput, setEditUrlInput] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Drag and drop states
  const [activeId, setActiveId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const migrationDone = useRef(false);

  const [origin, setOrigin] = useState("mylink.com");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.host);
    }
  }, []);

  // Initialize and listen to User Profile
  useEffect(() => {
    if (!user) return;

    const userDocRef = doc(db, "users", user.uid);
    const unsubscribe = onSnapshot(
      userDocRef,
      async (docSnap) => {
        if (!docSnap.exists()) {
          // Document does not exist, initialize it automatically with Auth info
          const defaultUsername = user.email ? user.email.split("@")[0] : user.uid;
          const newProfile: UserProfile = {
            userId: user.uid,
            displayName: user.displayName || "사용자",
            bioText: "저의 채널을 방문해주셔서 감사합니다! 🚀",
            profileImageUrl: user.photoURL || "",
            username: defaultUsername,
          };
          try {
            await setDoc(userDocRef, {
              ...newProfile,
              createdAt: serverTimestamp(),
            });
            setProfile(newProfile);
          } catch (err) {
            console.error("Error creating default profile in Firestore:", err);
          }
        } else {
          setProfile(docSnap.data() as UserProfile);
        }
        setProfileLoading(false);
      },
      (err) => {
        console.error("Error listening to user profile:", err);
        setProfileLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Real-time synchronization of links with Firestore
  useEffect(() => {
    if (!user) return;

    const colRef = collection(db, "users", user.uid, "links");
    const q = query(colRef, orderBy("order", "asc"));

    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        const items: LinkItem[] = [];
        snapshot.forEach((d) => {
          items.push({
            id: d.id,
            ...d.data(),
          } as LinkItem);
        });

        // Auto-migrate: assign order field to legacy links that don't have one
        const needsMigration = items.some((item) => item.order === undefined || item.order === null);
        if (needsMigration && !migrationDone.current) {
          migrationDone.current = true;
          // Sort by createdAt desc (same as old ordering) then assign order 0,1,2,...
          const sorted = [...items].sort((a, b) => {
            const aTime = a.createdAt?.toMillis?.() || 0;
            const bTime = b.createdAt?.toMillis?.() || 0;
            return bTime - aTime;
          });
          const batch = writeBatch(db);
          sorted.forEach((item, index) => {
            const docRef = doc(db, "users", user.uid, "links", item.id);
            batch.update(docRef, { order: index });
          });
          try {
            await batch.commit();
          } catch (err) {
            console.error("Migration failed:", err);
          }
          return; // onSnapshot will fire again with updated data
        }

        setLinks(items);
        setLoading(false);
      },
      (err) => {
        console.error("Firestore links fetch failed:", err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // DnD Sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Drag start handler
  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  // Drag end handler - reorder and save to Firestore
  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;

    if (!over || active.id === over.id || !user) return;

    const oldIndex = links.findIndex((l) => l.id === active.id);
    const newIndex = links.findIndex((l) => l.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(links, oldIndex, newIndex);
    setLinks(reordered); // Optimistic update

    setReordering(true);
    try {
      const batch = writeBatch(db);
      reordered.forEach((link, index) => {
        const docRef = doc(db, "users", user.uid, "links", link.id);
        batch.update(docRef, { order: index });
      });
      await batch.commit();
    } catch (err) {
      console.error("Error saving link order:", err);
    } finally {
      setReordering(false);
    }
  };

  // Helper to validate and format URL
  const formatAndValidateUrl = (url: string): string => {
    let cleanUrl = url.trim();
    if (!cleanUrl) {
      throw new Error("URL을 입력해 주세요.");
    }
    
    // Auto-prepend https:// if no protocol is given
    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = `https://${cleanUrl}`;
    }

    try {
      new URL(cleanUrl);
      return cleanUrl;
    } catch {
      throw new Error("올바른 형식의 URL을 입력해 주세요 (예: google.com).");
    }
  };

  // Add a new link
  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      setError("로그인이 필요합니다.");
      return;
    }

    const title = titleInput.trim();
    if (!title) {
      setError("링크 제목을 입력해 주세요.");
      return;
    }

    let url = "";
    try {
      url = formatAndValidateUrl(urlInput);
    } catch (err: any) {
      setError(err.message);
      return;
    }

    setSubmitting(true);
    try {
      const colRef = collection(db, "users", user.uid, "links");
      await addDoc(colRef, {
        linkTitle: title,
        targetUrl: url,
        clickCount: 0,
        order: links.length,
        createdAt: serverTimestamp(),
      });

      // Clear input fields
      setTitleInput("");
      setUrlInput("");
    } catch (err: any) {
      console.error("Error adding link:", err);
      setError("링크 추가에 실패했습니다. 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  // Delete a link
  const handleDeleteLink = async (id: string) => {
    if (!user) return;
    setDeletingId(id);
    try {
      const docRef = doc(db, "users", user.uid, "links", id);
      await deleteDoc(docRef);
    } catch (err) {
      console.error("Error deleting link:", err);
      alert("링크 삭제에 실패했습니다.");
    } finally {
      setDeletingId(null);
    }
  };

  // Start inline editing mode
  const handleStartEdit = (link: LinkItem) => {
    setEditingId(link.id);
    setEditTitleInput(link.linkTitle);
    setEditUrlInput(link.targetUrl);
    setEditError(null);
  };

  // Cancel editing mode
  const handleCancelEdit = () => {
    setEditingId(null);
    setEditTitleInput("");
    setEditUrlInput("");
    setEditError(null);
  };

  // Save changes
  const handleSaveEdit = async (id: string) => {
    if (!user) return;
    setEditError(null);

    const title = editTitleInput.trim();
    if (!title) {
      setEditError("링크 제목을 입력해 주세요.");
      return;
    }

    let url = "";
    try {
      url = formatAndValidateUrl(editUrlInput);
    } catch (err: any) {
      setEditError(err.message);
      return;
    }

    setSavingId(id);
    try {
      const docRef = doc(db, "users", user.uid, "links", id);
      await updateDoc(docRef, {
        linkTitle: title,
        targetUrl: url,
      });
      setEditingId(null);
    } catch (err) {
      console.error("Error updating link:", err);
      setEditError("수정에 실패했습니다. 다시 시도해 주세요.");
    } finally {
      setSavingId(null);
    }
  };

  // Copy public URL
  const handleCopyLink = () => {
    if (!profile) return;
    const publicUrl = `${window.location.origin}/${profile.username}`;
    navigator.clipboard.writeText(publicUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Full screen loader while auth is fetching
  if (authLoading || (user && profileLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-100">
        <div className="flex flex-col items-center gap-3">
          <Spinner className="w-8 h-8 text-emerald-400" />
          <p className="text-sm text-zinc-500">프로필 정보를 불러오고 있습니다...</p>
        </div>
      </div>
    );
  }

  // Fallback if user is somehow bypassed (normally layout.tsx guards this)
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-100 p-6 text-center">
        <Card className="max-w-md w-full bg-zinc-900/60 border-zinc-800/80 p-8 space-y-4 text-zinc-100 ring-0">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-xl font-bold">인증이 필요합니다</h2>
          <p className="text-sm text-zinc-400">관리자 대시보드에 접근하기 위해 로그인해 주세요.</p>
          <Button asChild className="w-full bg-zinc-100 text-zinc-950 hover:bg-white transition-colors font-bold rounded-xl h-11 border-none">
            <Link href="/login">로그인하러 가기</Link>
          </Button>
        </Card>
      </div>
    );
  }

  const publicPagePath = profile ? `/${profile.username}` : "#";

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Title Header */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-zinc-50 via-zinc-200 to-zinc-400 bg-clip-text text-transparent flex items-center gap-2.5">
            <Link2 className="w-7 h-7 text-emerald-400" />
            링크 관리
          </h1>
          <p className="text-sm text-zinc-400">
            공유하고자 하는 소셜 링크, 웹사이트를 간편하게 추가하고 관리하세요.
          </p>
        </div>
        <Badge variant="outline" className="hidden sm:inline-flex items-center gap-2 h-auto px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/10">
          <Sparkles className="w-3.5 h-3.5" />
          <span>실시간 저장 활성화</span>
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Profile Preview & Add Link Form */}
        <div className="lg:col-span-5 space-y-6">
          {/* Profile Card */}
          {profile && (
            <Card className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800/80 rounded-2xl p-6 shadow-xl relative overflow-hidden ring-0 text-zinc-100">
              <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-emerald-500/50 to-teal-400/50" />
              
              <h2 className="text-xs font-bold text-zinc-400 tracking-wider uppercase mb-4 flex items-center gap-1.5">
                <span className="w-1 h-3 rounded bg-emerald-500" />
                나의 프로필 미리보기
              </h2>

              <div className="flex items-center gap-4 mb-5">
                <Avatar className="w-14 h-14 border-2 border-emerald-500/30 p-0.5 shrink-0">
                  <AvatarImage src={profile.profileImageUrl || undefined} className="w-full h-full rounded-full object-cover" />
                  <AvatarFallback className="w-full h-full bg-zinc-800 flex items-center justify-center rounded-full">
                    <UserIcon className="w-6 h-6 text-zinc-400" />
                  </AvatarFallback>
                </Avatar>
                <div className="text-left overflow-hidden">
                  <h3 className="font-extrabold text-zinc-100 text-base leading-tight truncate">
                    {profile.displayName}
                  </h3>
                  <p className="text-xs text-emerald-400 font-medium leading-none mt-1">
                    @{profile.username}
                  </p>
                  <p className="text-[11px] text-zinc-400 leading-snug mt-1.5 line-clamp-1">
                    {profile.bioText}
                  </p>
                </div>
              </div>

              {/* Public Link Box */}
              <div className="bg-zinc-950/65 border border-zinc-800/85 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>공개 링크 주소</span>
                  <Badge variant="outline" className="text-[10px] text-emerald-400/80 bg-emerald-400/5 px-2 py-0.5 h-auto rounded border border-emerald-500/10 font-semibold hover:bg-emerald-400/5">
                    Live
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-2 overflow-hidden bg-zinc-900/60 p-2 rounded-lg border border-zinc-800">
                  <span className="text-xs text-zinc-300 font-mono truncate select-all">
                    {origin}/{profile.username}
                  </span>
                  <Button
                    onClick={handleCopyLink}
                    variant="outline"
                    size="icon"
                    className={`p-1.5 w-7 h-7 rounded-md border text-xs font-semibold flex items-center justify-center transition-all ${
                      copied
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/15"
                        : "bg-zinc-800 text-zinc-400 border-zinc-700 hover:text-zinc-200 hover:bg-zinc-700 hover:border-zinc-600"
                    }`}
                    title="링크 복사"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                </div>

                <div className="pt-1.5 flex gap-2">
                  <Button
                    asChild
                    variant="outline"
                    className="flex-1 h-9 rounded-lg bg-zinc-800 text-zinc-300 text-xs font-bold hover:bg-zinc-700 hover:text-white transition-all flex items-center justify-center gap-1.5 border border-zinc-700/50"
                  >
                    <Link href={publicPagePath} target="_blank">
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>공개 페이지 방문</span>
                    </Link>
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Add Link Form */}
          <Card className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800/80 rounded-2xl p-6 shadow-xl relative overflow-hidden ring-0 text-zinc-100">
            {/* Background glowing line */}
            <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-emerald-500 to-teal-400" />
            
            <h2 className="text-lg font-bold text-zinc-100 mb-5 flex items-center gap-2">
              <span className="w-1.5 h-4 rounded bg-emerald-500" />
              새 링크 추가
            </h2>

            <form onSubmit={handleAddLink} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-zinc-400" htmlFor="link-title">
                  링크 제목
                </Label>
                <Input
                  id="link-title"
                  type="text"
                  placeholder="예: 공식 웹사이트 🌐"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  className="w-full h-11 px-4 rounded-xl bg-zinc-950/80 border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500/50 focus-visible:border-emerald-500/50 transition-all animate-none"
                  disabled={submitting}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-zinc-400" htmlFor="target-url">
                  연결할 주소 (URL)
                </Label>
                <div className="relative">
                  <Input
                    id="target-url"
                    type="text"
                    placeholder="예: mylink.com 또는 https://..."
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    className="w-full h-11 pl-4 pr-10 rounded-xl bg-zinc-950/80 border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500/50 focus-visible:border-emerald-500/50 transition-all animate-none"
                    disabled={submitting}
                  />
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500">
                    <ExternalLink className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {error && (
                <Alert variant="destructive" className="flex items-start gap-2 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 text-rose-400 text-xs leading-relaxed animate-in fade-in duration-200">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-zinc-950 hover:text-zinc-950 font-bold hover:shadow-lg hover:shadow-emerald-500/10 hover:from-emerald-400 hover:to-teal-400 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none transition-all flex items-center justify-center gap-2 mt-2 border-none"
              >
                {submitting ? (
                  <Spinner className="w-5 h-5 text-zinc-950" />
                ) : (
                  <>
                    <Plus className="w-5 h-5" />
                    <span>추가하기</span>
                  </>
                )}
              </Button>
            </form>
          </Card>
        </div>

        {/* Right Column: Links List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between mb-1.5">
             <h2 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
              <span className="w-1.5 h-4 rounded bg-teal-400" />
              나의 링크 목록
              {links.length > 0 && (
                <Badge variant="secondary" className="text-xs bg-zinc-800 text-zinc-400 px-2.5 py-0.5 h-auto rounded-full font-medium ml-1 hover:bg-zinc-800">
                  {links.length}개
                </Badge>
              )}
              {reordering && (
                <span className="flex items-center gap-1.5 ml-2">
                  <Spinner className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-[10px] text-emerald-400 font-medium">순서 저장 중...</span>
                </span>
              )}
            </h2>
          </div>

          {loading ? (
            <Card className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-16 flex flex-col items-center justify-center space-y-4 text-zinc-100 ring-0">
              <Spinner className="w-8 h-8 text-emerald-400" />
              <p className="text-sm text-zinc-500">링크 목록을 실시간으로 가져오는 중입니다...</p>
            </Card>
          ) : links.length === 0 ? (
            /* Empty State */
            <Card className="bg-zinc-900/30 border border-zinc-800/60 border-dashed rounded-2xl p-16 flex flex-col items-center justify-center text-center space-y-4 text-zinc-100 ring-0">
              <div className="w-14 h-14 rounded-2xl bg-zinc-900 flex items-center justify-center border border-zinc-800">
                <Link2 className="w-6 h-6 text-zinc-500" />
              </div>
              <div className="space-y-1.5 max-w-sm">
                <h3 className="text-md font-bold text-zinc-300">등록된 링크가 없습니다</h3>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  왼쪽 폼을 활용하여 첫 번째 링크를 추가해 주세요. 추가된 링크는 즉시 저장되어 공유할 수 있게 됩니다.
                </p>
              </div>
            </Card>
          ) : (
            /* Link Cards List with Drag and Drop */
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={links.map((l) => l.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-3.5">
                  {links.map((link) => (
                    <SortableLinkCard
                      key={link.id}
                      link={link}
                      isEditing={editingId === link.id}
                      isDeleting={deletingId === link.id}
                      editTitleInput={editTitleInput}
                      editUrlInput={editUrlInput}
                      editError={editError}
                      savingId={savingId}
                      onStartEdit={handleStartEdit}
                      onCancelEdit={handleCancelEdit}
                      onSaveEdit={handleSaveEdit}
                      onDeleteLink={handleDeleteLink}
                      onEditTitleChange={setEditTitleInput}
                      onEditUrlChange={setEditUrlInput}
                    />
                  ))}
                </div>
              </SortableContext>

              {/* Drag Overlay - shows preview of dragged item */}
              <DragOverlay>
                {activeId ? (() => {
                  const activeLink = links.find((l) => l.id === activeId);
                  if (!activeLink) return null;
                  return (
                    <Card className="bg-zinc-900/90 backdrop-blur-xl border border-emerald-500/40 rounded-2xl p-5 shadow-2xl shadow-emerald-500/10 text-zinc-100 ring-0 rotate-1 scale-105">
                      <div className="flex items-center gap-3.5 overflow-hidden">
                        <div className="p-1 rounded-lg text-emerald-400 shrink-0">
                          <GripVertical className="w-4 h-4" />
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-zinc-950 flex items-center justify-center border border-zinc-800/80 shrink-0">
                          <Link2 className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div className="overflow-hidden text-left">
                          <h4 className="font-bold text-sm text-white truncate">{activeLink.linkTitle}</h4>
                          <p className="text-[11px] text-zinc-400 truncate">{activeLink.targetUrl}</p>
                        </div>
                      </div>
                    </Card>
                  );
                })() : null}
              </DragOverlay>
            </DndContext>
          )}
        </div>
      </div>
    </div>
  );
}
