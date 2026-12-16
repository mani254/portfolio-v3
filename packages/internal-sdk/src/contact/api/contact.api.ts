import type {
  SendContactEmailRequest,
  SendContactEmailResponse,
} from '@org/shared';
import { getApiClient } from '../../http/api-client';

export const contactApi = {
  submit: async (
    payload: SendContactEmailRequest,
  ): Promise<SendContactEmailResponse> => {
    return getApiClient().post('/contact', payload);
  },
};
