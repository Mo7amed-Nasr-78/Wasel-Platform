import { authService } from "@/api/services/auth.service";
import { useMutation } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function useSignup() {
    const { t } = useTranslation();
    const navigate = useNavigate();

    return useMutation({
        mutationKey: ["signup"],
        mutationFn: (data: { companyType: string, username: string, email: string, password: string }) => {
            toast.loading(t("جاري إنشاء الحساب"));
            return authService.signup(data)
        },

        onSuccess: (res) => {
            toast.dismiss();
            toast.success(t(res.data.message));
            setTimeout(() => {
                navigate('/signin');
            }, 1500)
        },

        onError: (err) => {
            const axiosMeg = isAxiosError(err) ? err.response?.data?.message : "شء ما حدث خطأ";
            toast.dismiss();
            toast.error(t(axiosMeg));
        }
    })
}