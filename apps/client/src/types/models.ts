export interface LeadMagnetCategory {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    created_at: string;
    updated_at: string;
}

export interface LeadMagnetSubtype {
    id: number;
    category_id: number;
    name: string;
    slug: string;
    description: string | null;
    created_at: string;
    updated_at: string;
    category?: LeadMagnetCategory;
}

export interface LeadMagnet {
    id: number;
    user_id: number;
    category_id: number;
    subtype_id: number;
    title: string;
    status: 'draft' | 'published' | 'archived';
    description: string | null;
    config: Record<string, any>;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    user?: User;
    category?: LeadMagnetCategory;
    subtype?: LeadMagnetSubtype;
    publication?: LeadMagnetPublication;
    leads?: Lead[];
}

export interface LeadMagnetPublication {
    id: number;
    lead_magnet_id: number;
    js_snippet_url: string | null;
    public_url: string | null;
    embed_enabled: boolean;
    hosted_enabled: boolean;
    created_at: string;
    updated_at: string;
    lead_magnet?: LeadMagnet;
}

export interface Lead {
    id: number;
    lead_magnet_id: number;
    score: number;
    email: string | null;
    name: string | null;
    phone_number: string | null;
    data: Record<string, any>;
    submitted_at: string;
    created_at: string;
    updated_at: string;
    lead_magnet?: LeadMagnet;
}

export interface User {
    id: number;
    name: string;
    email: string;
    email_verified_at: string | null;
    password?: string;
    remember_token?: string;
    google_id?: string;
    google_token?: string;
    google_refresh_token?: string;
    avatar?: string;
    created_at: string;
    updated_at: string;
}

export interface Account {
    id: number;
    user_id: number;
    name: string;
    created_at: string;
    updated_at: string;
    user?: User;
}

export interface BusinessProfile {
    id: number;
    user_id: number;
    name: string;
    logo: string | null;
    website: string | null;
    category: string | null;
    created_at: string;
    updated_at: string;
    user?: User;
    category_label?: string;
}