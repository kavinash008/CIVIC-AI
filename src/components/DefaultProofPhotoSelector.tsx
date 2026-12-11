import React, { useState } from "react";
import {
  SampleProofPhoto,
  getSamplePhotosForSelection,
  getDepartmentConfig,
} from "../data/defaultProofPhotos";

interface DefaultProofPhotoSelectorProps {
  departmentId: string;
  complaintTypeId: string;
  currentImage: string | null;
  isReferenceSample: boolean;
  selectedSamplePhotoTitle?: string | null;
  onSelectSamplePhoto: (sample: SampleProofPhoto) => void;
  onUploadCustomPhoto: (file: File) => void;
  onClearPhoto: () => void;
}

export const DefaultProofPhotoSelector: React.FC<DefaultProofPhotoSelectorProps> = ({
  departmentId,
  complaintTypeId,
  currentImage,
  isReferenceSample,
  selectedSamplePhotoTitle,
  onSelectSamplePhoto,
  onUploadCustomPhoto,
  onClearPhoto,
}) => {
  const [activeTab, setActiveTab] = useState<"suggested" | "upload">("suggested");
  const [isDragging, setIsDragging] = useState(false);

  const samplePhotos = getSamplePhotosForSelection(departmentId, complaintTypeId);
  const deptConfig = getDepartmentConfig(departmentId);
  const currentComplaintTypeConfig = deptConfig?.complaintTypes.find(
    (c) => c.id === complaintTypeId
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert("File size exceeds 10MB limit.");
        return;
      }
      onUploadCustomPhoto(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      if (file.size > 10 * 1024 * 1024) {
        alert("File size exceeds 10MB limit.");
        return;
      }
      onUploadCustomPhoto(file);
    }
  };

  return (
    <div className="space-y-4" id="upload-proof-section">
      {/* Upload Proof Header with Status Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-orange-400">
            Upload Proof / சான்று புகைப்படம்
          </label>
          <p className="text-[11px] text-white/60">
            Select a suggested sample proof photo for your complaint type or upload your real photo evidence.
          </p>
        </div>

        {/* Source Switcher Tabs */}
        {samplePhotos.length > 0 && (
          <div className="inline-flex rounded-xl bg-black/60 p-1 border border-white/10 text-xs">
            <button
              type="button"
              id="tab-suggested-proof"
              onClick={() => setActiveTab("suggested")}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "suggested"
                  ? "bg-orange-500 text-black shadow-md"
                  : "text-white/60 hover:text-white"
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">auto_awesome</span>
              <span>Sample Photos ({samplePhotos.length})</span>
            </button>
            <button
              type="button"
              id="tab-custom-upload"
              onClick={() => setActiveTab("upload")}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "upload"
                  ? "bg-orange-500 text-black shadow-md"
                  : "text-white/60 hover:text-white"
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">cloud_upload</span>
              <span>Upload Real Photo</span>
            </button>
          </div>
        )}
      </div>

      {/* Selected Image Active Display Card */}
      {currentImage ? (
        <div
          id="attached-proof-card"
          className="relative rounded-2xl overflow-hidden border border-white/20 bg-black/50 p-3 space-y-3 animate-fade-in"
        >
          <div className="relative rounded-xl overflow-hidden h-52 sm:h-60 bg-black/80">
            <img
              src={currentImage}
              alt="Attached Proof"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />

            {/* Top Action Buttons */}
            <div className="absolute top-2.5 right-2.5 flex items-center gap-2">
              <button
                type="button"
                id="btn-remove-proof"
                onClick={onClearPhoto}
                className="bg-black/85 hover:bg-red-500 text-white p-2 rounded-full backdrop-blur-md border border-white/20 transition-all cursor-pointer shadow-lg hover:scale-105"
                title="Remove attached photo"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>

            {/* Proof Badge Indicator */}
            <div className="absolute top-2.5 left-2.5">
              {isReferenceSample ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/85 text-amber-300 border border-amber-500/40 text-[11px] font-bold backdrop-blur-md shadow-lg">
                  <span className="material-symbols-outlined text-sm text-amber-400">bookmarks</span>
                  <span>📌 Reference Sample Photo (மாதிரி குறிப்பு ஆதாரம்)</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/90 text-emerald-300 border border-emerald-500/50 text-[11px] font-bold backdrop-blur-md shadow-lg">
                  <span className="material-symbols-outlined text-sm text-emerald-400">verified</span>
                  <span>✅ Citizen Uploaded Real Photo (நேரடி ஆதாரம்)</span>
                </div>
              )}
            </div>

            {/* Bottom Status Banner */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-black/85 backdrop-blur-md rounded-xl p-2.5 border border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-orange-400 text-base shrink-0">
                  smart_toy
                </span>
                <p className="text-[11px] text-white/90 truncate font-semibold">
                  {selectedSamplePhotoTitle || "Photo attached for Gemini Vision & Priority Analysis"}
                </p>
              </div>
              <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-400 border border-orange-500/30 shrink-0">
                Ready to Submit
              </span>
            </div>
          </div>

          {/* Reference Notice & Disclaimer */}
          {isReferenceSample && (
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300/90 flex items-start gap-2">
              <span className="material-symbols-outlined text-sm text-amber-400 mt-0.5 shrink-0">
                info
              </span>
              <div className="flex-1 space-y-0.5">
                <p className="font-bold text-amber-200">
                  Reference Sample Notice / மாதிரி புகைப்பட அறிவிப்பு:
                </p>
                <p className="text-white/70 text-[10px] leading-relaxed">
                  This image is a representative sample photo used to assist AI vision categorization and department dispatch. You can also upload your own actual photo below at any time.
                </p>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* Suggested Default Proof Photos Section */}
      {activeTab === "suggested" && samplePhotos.length > 0 && (
        <div className="space-y-2.5" id="suggested-photos-container">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-orange-400/90 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-sm">filter_vintage</span>
              Suggested Proof Photos for:{" "}
              <span className="text-white font-black">
                {currentComplaintTypeConfig?.name || deptConfig?.name || "Selected Type"}
              </span>
            </span>
            <span className="text-[10px] text-white/40">Tap any photo to select</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {samplePhotos.map((sample) => {
              const isSelected = currentImage === sample.imageUrl && isReferenceSample;
              return (
                <div
                  key={sample.id}
                  id={`sample-card-${sample.id}`}
                  onClick={() => onSelectSamplePhoto(sample)}
                  className={`group relative rounded-2xl overflow-hidden border p-3 flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected
                      ? "bg-orange-500/15 border-orange-500 ring-2 ring-orange-500/40 shadow-[0_0_20px_rgba(249,115,22,0.2)]"
                      : "bg-black/40 border-white/10 hover:border-orange-500/40 hover:bg-white/5"
                  }`}
                >
                  <div className="relative rounded-xl overflow-hidden h-36 bg-black/60 mb-2.5">
                    <img
                      src={sample.imageUrl}
                      alt={sample.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-2 left-2">
                      <span className="text-[10px] font-black uppercase tracking-wider bg-black/80 text-orange-400 px-2 py-0.5 rounded-md backdrop-blur-md border border-white/10">
                        {sample.badgeLabel}
                      </span>
                    </div>
                    {isSelected && (
                      <div className="absolute top-2 right-2 bg-orange-500 text-black rounded-full p-1 shadow-lg">
                        <span className="material-symbols-outlined text-sm block font-black">
                          check
                        </span>
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-white group-hover:text-orange-300 transition-colors line-clamp-1">
                      {sample.title}
                    </h4>
                    <p className="text-[10px] text-orange-400/80 font-medium line-clamp-1 mb-1">
                      {sample.titleTa}
                    </p>
                    <p className="text-[11px] text-white/50 line-clamp-2 leading-relaxed">
                      {sample.description}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between">
                    <span className="text-[10px] text-white/40 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[13px] text-amber-400">
                        bookmark
                      </span>
                      Sample Reference
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectSamplePhoto(sample);
                      }}
                      className={`text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                        isSelected
                          ? "bg-orange-500 text-black shadow-md"
                          : "bg-white/10 hover:bg-orange-500 hover:text-black text-white"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[13px]">
                        {isSelected ? "check_circle" : "add_photo_alternate"}
                      </span>
                      {isSelected ? "Selected" : "Use Sample"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Upload Custom Real Photo Option */}
      {(activeTab === "upload" || samplePhotos.length === 0 || !currentImage) && (
        <div className="space-y-2">
          {samplePhotos.length > 0 && activeTab === "suggested" && (
            <div className="flex items-center gap-2 my-2">
              <div className="flex-1 h-px bg-white/10"></div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">
                Or Upload Real Evidence
              </span>
              <div className="flex-1 h-px bg-white/10"></div>
            </div>
          )}

          <label
            id="dropzone-custom-photo"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
              isDragging
                ? "border-orange-500 bg-orange-500/10 scale-[0.99]"
                : "border-white/20 bg-black/20 hover:border-orange-500/50 hover:bg-white/5"
            } group`}
          >
            <input
              type="file"
              id="file-input-proof"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 rounded-full bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 mb-2.5 group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-2xl">add_a_photo</span>
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              Tap or Drag to upload your own real photo
            </span>
            <span className="text-[11px] text-orange-400/80 mt-0.5">
              நேரடி புகைப்படத்தை பதிவேற்றவும் (JPG, PNG up to 10MB)
            </span>
            <span className="text-[10px] text-white/40 mt-1">
              Your uploaded photo is treated as authentic citizen ground truth.
            </span>
          </label>
        </div>
      )}
    </div>
  );
};
