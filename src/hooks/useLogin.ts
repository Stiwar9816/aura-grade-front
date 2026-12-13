"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UserRole } from "@/interface";
import { useAuth } from "./";

export const useLogin = () => {
	const router = useRouter();
	const { login: loginCore, verifyOtp, isLoading, error } = useAuth();
	const [formData, setFormData] = useState({
		email: "",
		password: "",
		rememberMe: false,
	});
	const [showPassword, setShowPassword] = useState(false);
	const [otp, setOtp] = useState("");
	const [useRecoveryCode, setUseRecoveryCode] = useState(false);
	const verifying = useRef(false);
	const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
	const [completedRole, setCompletedRole] = useState<UserRole | null>(null);
	const [twoFactorChallenge, setTwoFactorChallenge] = useState<{
		challengeToken: string;
		expiresAt?: string;
		otpAuthUri?: string;
		requiresSetup: boolean;
		setupKey?: string;
	} | null>(null);

	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const { name, value, type, checked } = e.target;
		setFormData((prev) => ({
			...prev,
			[name]: type === "checkbox" ? checked : value,
		}));
	};

	const handleTogglePassword = () => setShowPassword(!showPassword);

	// Los códigos del autenticador tienen 6 dígitos; los de recuperación, 24 caracteres hex.
	const otpLength = useRecoveryCode ? 24 : 6;

	const submitOtp = async (code: string) => {
		if (!twoFactorChallenge || verifying.current) return;
		verifying.current = true;
		try {
			const result = await verifyOtp(twoFactorChallenge.challengeToken, code);
			if (result.requiresTwoFactor && result.challengeToken) {
				setOtp("");
				setUseRecoveryCode(false);
				setTwoFactorChallenge({
					challengeToken: result.challengeToken,
					expiresAt: result.expiresAt,
					otpAuthUri: result.otpAuthUri,
					setupKey: result.setupKey,
					requiresSetup: Boolean(result.requiresTwoFactorSetup),
				});
			} else if (result.success && result.user) {
				if (result.recoveryCodes?.length) {
					setRecoveryCodes(result.recoveryCodes);
					setCompletedRole(result.user.role);
				} else redirectForRole(result.user.role);
			} else {
				setOtp("");
			}
		} finally {
			verifying.current = false;
		}
	};

	const handleOtpChange = (value: string) => {
		const code = value
			.replace(useRecoveryCode ? /[^a-fA-F0-9]/g : /\D/g, "")
			.slice(0, otpLength);
		setOtp(code);
		if (code.length === otpLength && code !== otp) void submitOtp(code);
	};

	const toggleRecoveryCode = () => {
		setOtp("");
		setUseRecoveryCode((previous) => !previous);
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (twoFactorChallenge) {
			if (otp.length === otpLength) await submitOtp(otp);
			return;
		}
		const result = await loginCore(formData);
		if (result.requiresTwoFactor && result.challengeToken) {
			setOtp("");
			setTwoFactorChallenge({
				challengeToken: result.challengeToken,
				expiresAt: result.expiresAt,
				otpAuthUri: result.otpAuthUri,
				requiresSetup: Boolean(result.requiresTwoFactorSetup),
				setupKey: result.setupKey,
			});
			return;
		}

		if (result.success && result.user) {
			redirectForRole(result.user.role);
		}
	};

	const redirectForRole = (role: UserRole) => {
		const destination =
			role === UserRole.ADMIN || role === UserRole.TEACHER
				? "/teacher"
				: "/student";
		router.push(destination);
	};

	const cancelTwoFactor = () => {
		setOtp("");
		setUseRecoveryCode(false);
		setTwoFactorChallenge(null);
	};

	const handleSocialLogin = (provider: string) => {
		console.log(`Login with ${provider}`);
	};

	return {
		recoveryCodes,
		finishRecoverySetup: () => {
			setRecoveryCodes([]);
			if (completedRole) redirectForRole(completedRole);
		},
		formData,
		setFormData,
		showPassword,
		isLoading,
		error,
		otp,
		otpLength,
		useRecoveryCode,
		handleOtpChange,
		toggleRecoveryCode,
		twoFactorChallenge,
		cancelTwoFactor,
		handleChange,
		handleTogglePassword,
		handleSubmit,
		handleSocialLogin,
	};
};
