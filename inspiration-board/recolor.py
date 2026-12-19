# -*- coding: utf-8 -*-
import io, os

base = r"E:\graduateschool\resume"

def patch(path, pairs):
    full = os.path.join(base, path)
    s = io.open(full, encoding="utf-8-sig").read()
    orig = s
    for old, new in pairs:
        s = s.replace(old, new)
    if s != orig:
        io.open(full, "w", encoding="utf-8", newline="").write(s)
        print("patched", path)
    else:
        print("nochange", path)

# landing-cta usages inside the app (not the landing pages) -> violet signal
for f in [
    r"components\dashboard\NewResumeDialog.tsx",
    r"components\dashboard\ResumeCard.tsx",
    r"components\settings\ApiKeySettingsForm.tsx",
]:
    patch(f, [("landing-cta", "signal")])

# bg-ink primary buttons -> violet
patch(r"components\experiences\ExperienceLibrary.tsx", [
    ('rounded-xl bg-ink px-4 py-2 text-sm font-medium text-white', 'rounded-xl bg-signal px-4 py-2 text-sm font-medium text-white shadow-[0_4px_14px_rgba(124,92,252,0.35)]'),
])
patch(r"components\resume\editor\ExperienceLibraryPicker.tsx", [
    ('rounded-xl bg-ink px-3 py-2 text-xs font-medium text-white', 'rounded-xl bg-signal-soft px-3 py-2 text-xs font-medium text-signal'),
])
patch(r"components\resume\editor\SectionVersionModal.tsx", [
    ('rounded-full bg-ink px-4 py-2 text-[12px] font-medium text-white', 'rounded-full bg-signal px-4 py-2 text-[12px] font-medium text-white'),
])
print("done")
