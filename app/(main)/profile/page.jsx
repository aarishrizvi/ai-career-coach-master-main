import OnboardingForm from "@/app/(main)/onboarding/_components/onboarding-form";
import { industries } from "@/data/industries";
import { getOrCreateAppUser } from "@/lib/auth";

function toSlug(value) {
  return value.toLowerCase().replace(/ /g, "-");
}

function parseIndustryValue(industryValue) {
  if (!industryValue || !industryValue.includes("-")) {
    return { industry: "", subIndustry: "" };
  }

  const [industry, ...subIndustryParts] = industryValue.split("-");
  const subIndustrySlug = subIndustryParts.join("-");

  const industryRecord = industries.find((item) => item.id === industry);
  if (!industryRecord) {
    return { industry: "", subIndustry: "" };
  }

  const subIndustry =
    industryRecord.subIndustries.find((value) => toSlug(value) === subIndustrySlug) || "";

  return { industry, subIndustry };
}

export default async function ProfilePage() {
  const { appUser } = await getOrCreateAppUser();
  const parsedIndustry = parseIndustryValue(appUser.industry);

  return (
    <main>
      <OnboardingForm
        industries={industries}
        initialValues={{
          industry: parsedIndustry.industry,
          subIndustry: parsedIndustry.subIndustry,
          experience:
            appUser.experience === null || appUser.experience === undefined
              ? ""
              : String(appUser.experience),
          skills: Array.isArray(appUser.skills) ? appUser.skills.join(", ") : "",
          bio: appUser.bio || "",
        }}
        submitLabel="Save Profile"
        successMessage="Profile updated successfully!"
        redirectTo="/dashboard"
      />
    </main>
  );
}