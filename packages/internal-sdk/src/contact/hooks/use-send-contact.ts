import { useMutation } from '@tanstack/react-query';
import type {
  SendContactEmailRequest,
  SendContactEmailResponse,
} from '@org/shared';
import { contactApi } from '../api/contact.api';

export function useSendContactMutation() {
  return useMutation<
    SendContactEmailResponse,
    Error,
    SendContactEmailRequest
  >({
    mutationFn: (payload) => contactApi.submit(payload),
  });
}
