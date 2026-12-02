import { create } from "zustand";
import axiosInstance from "@/utils/axios";
import { AxiosError } from "axios";
import { toast } from "sonner";

interface authUser {
  _id: string;
  name: string;
  email: string;
  role: "doctor" | "patient";
  bio?: string;
  profilePicture?: string;
  doctorId?: string;
  entitlement?: {
    entitled: boolean;
  };
  subscription?: {
    status: "trialing" | "active" | "past_due" | "canceled" | "expired";
    plan: "premium" | "basic";
    trialEndsAt: Date;
    billingCycleEndsAt?: Date;
  };
}

interface AuthStore {
  login: (email: string, password: string) => Promise<void>;
  signup: (
    email: string,
    password: string,
    name: string,
    role: "doctor" | "patient",
  ) => Promise<void>;
  checkAuth: (options?: { background?: boolean; signal?: AbortSignal }) => Promise<authUser | null>;
  logout: () => Promise<void>;

  authUser: authUser | null;
  isCheckingAuth: boolean;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  authUser: null,
  isCheckingAuth: false,
  login: async (email: string, password: string) => {
    const formData = {
      email,
      password,
    };
    try {
      const response = await axiosInstance.post("/auth/login", formData);
      set({ authUser: response.data.user });
      localStorage.setItem("user_role", response.data.user.role);
      toast(response.data.message);
      await get().checkAuth({ background: true });
    } catch (error) {
      const axiosError = error as AxiosError<{ message: string }>;
      const errorMessage =
        axiosError.response?.data?.message || "Login failed. Please try again.";
      toast.error(errorMessage);
    }
  },

  signup: async (
    name: string,
    email: string,
    password: string,
    role: string,
  ) => {
    const formData = {
      name,
      email,
      password,
      role,
    };
    try {
      const response = await axiosInstance.post("/auth/register", formData);
      console.log(response);
      set({ authUser: response.data.user });
      toast(response.data.message);
      localStorage.setItem("user_role", response.data.user.role);
      await get().checkAuth({ background: true });
    } catch (error) {
      const axiosError = error as AxiosError<{ message: string }>;
      const errorMessage =
        axiosError.response?.data?.message ||
        "Signup failed. Please try again.";
      toast.error(errorMessage);
    }
  },

  logout: async () => {
    try {
      const response = await axiosInstance.post("/auth/logout");
      toast.success(response.data.message);
      set({ authUser: null });
    } catch (error) {
      const axiosError = error as AxiosError<{ message: string }>;
      const errorMessage =
        axiosError.response?.data?.message || "Error logging out";
      toast.error(errorMessage);
    } finally {
      set({ authUser: null });
      localStorage.removeItem("user_role");
    }
  },

  checkAuth: async ({ background = false, signal } = {}) => {
    if (!background) set({ isCheckingAuth: true });

    try {
      const { data } = await axiosInstance.get<authUser>("/auth/checkAuth", {
        signal,
        params: { _: Date.now() },
      });
      if (signal?.aborted) return null;

      set({ authUser: data });
      return data;
    } catch (error) {
      if (!background && !signal?.aborted) console.log(error);
      return null;
    } finally {
      if (!background) set({ isCheckingAuth: false });
    }
  },
}));
