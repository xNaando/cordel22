import { storage } from 'src/boot/firebase';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';

/**
 * Uploads an image to Firebase Storage and returns the download URL.
 * @param file The file to upload
 * @param folder The folder path (e.g., 'products', 'categories')
 * @returns Promise<string> The download URL
 */
export const uploadImageToFirebase = async (file: File, folder: string): Promise<string> => {
    try {
        // Create a unique filename to avoid overwrites and issues with special chars
        const extension = file.name.split('.').pop();
        const uuid = crypto.randomUUID();
        const fileName = `${uuid}.${extension}`;
        const fullPath = `${folder}/${fileName}`;

        const fileRef = storageRef(storage, fullPath);

        // Upload the file
        const snapshot = await uploadBytes(fileRef, file);

        // Get the download URL
        const url = await getDownloadURL(snapshot.ref);
        return url;
    } catch (error) {
        console.error('Erro no upload para Firebase Storage:', error);
        throw error;
    }
};
