import { getOrCreateAppUser } from "@/lib/auth";

export const checkUser = async () => {
  try {
    const { appUser } = await getOrCreateAppUser();
    return appUser;
  } catch (error) {
    return null;
  }
};
