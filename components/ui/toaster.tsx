"use client"

import { useAppState } from "@/hooks/use-app-state"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"

export function Toaster() {
  const { state, dispatch } = useAppState();
  const { toasts } = state.uiState;

  const handleToastOpenChange = (toastId: string, open: boolean) => {
    if (!open) {
      // Remove focus from any active element to prevent outline persistence
      if (document.activeElement && 'blur' in document.activeElement) {
        (document.activeElement as HTMLElement).blur();
      }
      
      // When toast is closed, completely remove it from state
      dispatch({
        type: "REMOVE_TOAST",
        payload: toastId,
      });
    }
  };

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }: any) {
        return (
          <Toast 
            key={id} 
            {...props}
            onOpenChange={(open) => handleToastOpenChange(id, open)}
          >
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
