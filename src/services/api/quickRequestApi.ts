import api from './axiosConfig';

export interface QuickRequestAttachmentDto {
  id: string;
  url: string;
  originalFileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface QuickRequestDto {
  id: string;
  requestNumber: string;
  type: 'Order' | 'Quotation';
  customerName: string;
  details: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Completed';
  adminNotes?: string | null;
  repId: string | null;
  repName: string;
  assignedReps?: { id: string; fullName: string; employeeCode: string }[];
  assignmentVersion?: string | null;
  createdBy?: string | null;
  items?: Array<{
    description: string;
    itemCode?: string | null;
    uom?: string | null;
    taxCode?: string | null;
    allIncPrice?: number | null;
    totalPrice?: number | null;
    quantity: number;
  }>;

  // Existing field kept for backward compatibility.
  // Contains image URLs only.
  imageUrls: string[];

  // New generic attachment collection.
  // Contains both images and PDFs.
  attachments: QuickRequestAttachmentDto[];

  createdAt: string;
  updatedAt?: string | null;
  deletedAt?: string | null;
}

export interface GuestQuickOrderTrackingAttachmentDto {
  id: string;
  originalFileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface GuestQuickOrderTrackingDto {
  requestNumber: string;
  businessName: string;
  contactPerson: string;
  contactNumberMasked: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Completed';
  createdAt: string;
  items: Array<{
    description: string;
    itemCode?: string | null;
    uom?: string | null;
    taxCode?: string | null;
    allIncPrice?: number | null;
    totalPrice?: number | null;
    size?: string | null;
    brand?: string | null;
    quantity: number;
  }>;
  attachments: GuestQuickOrderTrackingAttachmentDto[];
}
export interface CreateQuickRequestDto {
  type: 'Order' | 'Quotation';
  customerName: string;
  details: string;
}

export interface UpdateQuickRequestStatusDto {
  status: string;
  adminNotes?: string;
}

export const quickRequestApi = {
  getEligibleReps: (id: string) =>
    api.get<{ data: { id: string; fullName: string; employeeCode: string }[] }>('/quick-requests/' + id + '/eligible-reps'),

  assignReps: (id: string, repIds: string[], expectedRepIds: string[], expectedVersion: string | null) =>
    api.put<{ data: QuickRequestDto }>('/quick-requests/' + id + '/rep-assignments', { repIds, expectedRepIds, expectedVersion }),

  assignRep: (id: string, repId: string | null, expectedRepId: string | null) =>
    api.put<{ data: QuickRequestDto }>('/quick-requests/' + id + '/rep-assignment', { repId, expectedRepId }),



  // ── Rep ───────────────────────────────────────────────────────────────────

  create: (dto: CreateQuickRequestDto) =>
    api.post<{ data: QuickRequestDto }>(
      '/rep/quick-requests',
      dto,
    ),

  // Public customer portal submission.
  submitGuest: (form: FormData) =>
    api.post<{ data: QuickRequestDto }>(
      '/public/quick-orders',
      form,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    ),
  trackGuestOrder: (dto: { requestNumber: string; phoneNumber: string }) =>
    api.post<{ data: GuestQuickOrderTrackingDto }>(
      '/public/quick-orders/track',
      dto,
    ),

  downloadGuestAttachment: (
    requestNumber: string,
    attachmentId: string,
    phoneNumber: string,
  ) =>
    api.post<Blob>(
      '/public/quick-orders/' + encodeURIComponent(requestNumber) + '/attachments/' + attachmentId,
      { phoneNumber },
      { responseType: 'blob' },
    ),
  // Upload images and/or PDF attachments.
  // Backend keeps the existing endpoint for backward compatibility.
  uploadImages: (id: string, files: File[]) => {
    const form = new FormData();

    files.forEach((file) => {
      form.append('images', file);
    });

    return api.post<{ data: QuickRequestDto }>(
      `/rep/quick-requests/${id}/images`,
      form,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );
  },

  repGetAll: (type?: string) =>
    api.get<{ data: QuickRequestDto[] }>(
      '/rep/quick-requests',
      {
        params: type ? { type } : undefined,
      },
    ),

  repGetById: (id: string) =>
    api.get<{ data: QuickRequestDto }>(
      `/rep/quick-requests/${id}`,
    ),

  // ── Admin ─────────────────────────────────────────────────────────────────

  adminCreate: (dto: CreateQuickRequestDto) =>
    api.post<{ data: QuickRequestDto }>(
      '/admin/quick-requests',
      dto,
    ),

  // Upload images and/or PDF attachments.
  // Backend keeps the existing endpoint for backward compatibility.
  adminUploadImages: (id: string, files: File[]) => {
    const form = new FormData();

    files.forEach((file) => {
      form.append('images', file);
    });

    return api.post<{ data: QuickRequestDto }>(
      `/admin/quick-requests/${id}/images`,
      form,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );
  },

  adminGetAll: (
    type?: string,
    status?: string,
  ) =>
    api.get<{ data: QuickRequestDto[] }>(
      '/admin/quick-requests',
      {
        params: {
          ...(type && { type }),
          ...(status && { status }),
        },
      },
    ),

  adminGetById: (id: string) =>
    api.get<{ data: QuickRequestDto }>(
      `/admin/quick-requests/${id}`,
    ),

  adminUpdateStatus: (
    id: string,
    dto: UpdateQuickRequestStatusDto,
  ) =>
    api.put<{ data: QuickRequestDto }>(
      `/admin/quick-requests/${id}/status`,
      dto,
    ),

  adminSoftDelete: (id: string) =>
    api.delete<{ data: string }>(
      `/admin/quick-requests/${id}`,
    ),

  adminGetTrash: (type?: string) =>
    api.get<{ data: QuickRequestDto[] }>(
      '/admin/quick-requests/trash',
      {
        params: type ? { type } : undefined,
      },
    ),

  adminRestore: (id: string) =>
    api.post<{ data: string }>(
      `/admin/quick-requests/${id}/restore`,
    ),

  adminPurge: (id: string) =>
    api.post<{ data: string }>(
      '/admin/quick-requests/' + id + '/permanent',
    ),

  // ── Rep trash ─────────────────────────────────────────────────────────────

  repDelete: (id: string) =>
    api.delete<{ data: string }>(
      `/rep/quick-requests/${id}`,
    ),

  repGetTrash: (type?: string) =>
    api.get<{ data: QuickRequestDto[] }>(
      '/rep/quick-requests/trash',
      {
        params: type ? { type } : undefined,
      },
    ),

  repPurge: (id: string) =>
    api.post<{ data: string }>(
      '/rep/quick-requests/' + id + '/permanent',
    ),

  repRestore: (id: string) =>
    api.post<{ data: string }>(
      `/rep/quick-requests/${id}/restore`,
    ),

  // ── Coordinator ──────────────────────────────────────────────────────────

  coordinatorGetAll: (
    type?: string,
    status?: string,
  ) =>
    api.get<{ data: QuickRequestDto[] }>(
      '/coordinator/quick-requests',
      {
        params: {
          ...(type && { type }),
          ...(status && { status }),
        },
      },
    ),

  coordinatorDelete: (id: string) =>
    api.delete<{ data: string }>(
      `/coordinator/quick-requests/${id}`,
    ),

  coordinatorUpdateStatus: (
    id: string,
    dto: UpdateQuickRequestStatusDto,
  ) =>
    api.put<{ data: QuickRequestDto }>(
      `/coordinator/quick-requests/${id}/status`,
      dto,
    ),

  coordinatorGetTrash: (type?: string) =>
    api.get<{ data: QuickRequestDto[] }>(
      '/coordinator/quick-requests/trash',
      {
        params: type ? { type } : undefined,
      },
    ),

  coordinatorPurge: (id: string) =>
    api.post<{ data: string }>(
      '/coordinator/quick-requests/' + id + '/permanent',
    ),

  coordinatorRestore: (id: string) =>
    api.post<{ data: string }>(
      `/coordinator/quick-requests/${id}/restore`,
    ),
};
