import axios from 'axios';
import { db } from 'src/boot/firebase';
import { doc, getDoc } from 'firebase/firestore';

const IMGBB_API_URL = 'https://api.imgbb.com/1/upload';

export interface ImgBBResponse {
    data: {
        url: string;
        delete_url: string;
        thumb: {
            url: string;
        };
    };
    success: boolean;
    status: number;
}

export const uploadImageToImgBB = async (file: File): Promise<string> => {
    try {
        // 1. Get API Key from Firestore
        const settingsRef = doc(db, 'settings', 'global');
        const settingsSnap = await getDoc(settingsRef);

        if (!settingsSnap.exists()) {
            throw new Error('Configurações não encontradas. Configure a API Key do ImgBB no painel de admin.');
        }

        const apiKey = settingsSnap.data().imgbbApiKey;
        if (!apiKey) {
            throw new Error('API Key do ImgBB não configurada.');
        }

        // 2. Prepare Form Data
        const formData = new FormData();
        formData.append('image', file);
        formData.append('key', apiKey);

        // 3. Upload
        const response = await axios.post<ImgBBResponse>(IMGBB_API_URL, formData);

        if (response.data.success) {
            return response.data.data.url;
        } else {
            throw new Error('Falha no upload para o ImgBB');
        }
    } catch (error) {
        console.error('Erro no upload de imagem:', error);
        throw error;
    }
};
