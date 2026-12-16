export interface SendContactEmailRequest {
  name: string;
  email: string;
  topic: string;
  message: string;
  phoneNo?: string;
  company?: string;
  country?: string;
}

export interface SendContactEmailResponse {
  success: boolean;
  message: string;
}
