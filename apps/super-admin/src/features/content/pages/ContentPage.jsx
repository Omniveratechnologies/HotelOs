import {
  Button,
  Header,
  InlineBanner,
  Input,
  SectionCard,
} from "@hotelos/ui/components";
import VideoSlotCard from "../components/VideoSlotCard.jsx";
import {
  useContentVideoMutations,
  useContentVideos,
} from "../hooks/useContentVideos.js";

const SLOTS = [
  {
    key: "home",
    label: "Home",
    description: "Video shown on the public home page.",
  },
  { key: "pms", label: "PMS", description: "Video shown in the PMS surface." },
  { key: "pos", label: "POS", description: "Video shown in the POS surface." },
  {
    key: "fallback",
    label: "Fallback",
    description: "Video used when another slot has no video configured.",
  },
];

export default function ContentPage() {
  const { settings, isLoading, isFetching, error, refetch } =
    useContentVideos();
  const mutations = useContentVideoMutations();
  const publicBaseUrl = settings.publicBaseUrl || "";

  return (
    <>
      <Header
        pageTitle="Content"
        pageDescription="Manage the videos played across the home, PMS, POS and fallback surfaces."
      />

      <main className="flex-1 space-y-5 px-6 py-8 lg:px-10">
        <SectionCard title="Public playback base URL">
          <Input
            id="public-base-url"
            label="Base URL"
            value={publicBaseUrl}
            readOnly
            placeholder="Not configured"
            hint="Read-only: set in the backend environment (R2_PUBLIC_BASE_URL). Uploaded videos are played from this base URL."
          />
        </SectionCard>

        {error && (
          <InlineBanner
            variant="error"
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => refetch()}
                loading={isFetching}
              >
                Retry
              </Button>
            }
          >
            {error}
          </InlineBanner>
        )}

        {isLoading ? (
          <div className="grid gap-5 xl:grid-cols-2">
            {SLOTS.map((slot) => (
              <div
                key={slot.key}
                className="h-96 animate-pulse rounded-2xl border border-gray-200 bg-white"
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-5 xl:grid-cols-2">
            {SLOTS.map((slot) => (
              <VideoSlotCard
                key={slot.key}
                slot={slot.key}
                label={slot.label}
                description={slot.description}
                settings={settings}
                publicBaseUrl={publicBaseUrl}
                mutations={mutations}
              />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
