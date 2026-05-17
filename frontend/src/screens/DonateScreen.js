import React, { useState, useContext } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Image, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import API_URL from '../api/config';
import { DonatedItemsContext } from '../../App';
import showAlert from '../utils/alert';

export default function DonateScreen({ navigation }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const { addDonatedItem } = useContext(DonatedItemsContext);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showAlert('Permission needed', 'Camera roll permission is required to pick an image.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const getBlobFromUri = async (uri) => {
    if (uri.startsWith('data:')) {
      return new Promise((resolve) => {
        const byteString = atob(uri.split(',')[1]);
        const mimeString = uri.split(',')[0].split(':')[1].split(';')[0];
        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < byteString.length; i++) {
          ia[i] = byteString.charCodeAt(i);
        }
        resolve(new Blob([ab], { type: mimeString }));
      });
    }
    const res = await fetch(uri);
    return await res.blob();
  };

  const handleDonate = async () => {
    if (!title.trim()) {
      showAlert('Missing Info', 'Please enter a product name.');
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('donor_id', 'demo_user');

    try {
      if (image) {
        let filename = image.split('/').pop() || 'photo.jpg';
        if (filename.length > 100 || filename.startsWith('data:')) {
          filename = 'photo.jpg';
        }

        const match = /\.(\w+)$/.exec(filename);
        let type = match ? `image/${match[1].toLowerCase()}` : 'image/jpeg';
        if (type === 'image/jpg') type = 'image/jpeg';

        if (Platform.OS === 'web') {
          try {
            const blob = await getBlobFromUri(image);
            formData.append('image', blob, filename);
          } catch (e) {
            console.error("Image processing error:", e);
            showAlert('Error', 'Failed to process image: ' + e.message);
            setLoading(false);
            return;
          }
        } else {
          formData.append('image', { uri: image, name: filename, type });
        }
      }
    } catch (e) {
      showAlert('Error', 'Error preparing form data');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/donate`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        showAlert('Success', 'You have donated an item. Thank you 🎁', () => navigation.goBack());
      } else {
        showAlert('Error', data.error || 'Failed to donate item.');
      }
    } catch (error) {
      console.warn('Backend unreachable, saving locally:', error.message);
      addDonatedItem({
        _id: `local_${Date.now()}`,
        title: title.trim(),
        description: description.trim(),
        image_path: null,
        localImageUri: image || null,
        status: 'available',
      });
      showAlert('Success', 'You have donated an item. Thank you 🎁', () => navigation.goBack());
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Donate an Item</Text>
        <Text style={styles.subheading}>Help fellow students — all items are free!</Text>

        {/* Product Name */}
        <Text style={styles.label}>Product Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Calculus Textbook"
          placeholderTextColor="#aaa"
          value={title}
          onChangeText={setTitle}
        />

        {/* Description */}
        <Text style={styles.label}>Short Description</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="e.g. Used but in good condition"
          placeholderTextColor="#aaa"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
        />

        {/* Image Picker */}
        <Text style={styles.label}>Image (optional)</Text>
        <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
          {image ? (
            <Image source={{ uri: image }} style={styles.previewImage} />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Text style={styles.imagePlaceholderIcon}>📷</Text>
              <Text style={styles.imagePlaceholderText}>Tap to add a photo</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Donate Button */}
        <TouchableOpacity
          style={[styles.donateButton, loading && styles.donateButtonDisabled]}
          onPress={handleDonate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.donateButtonText}>🎁 Donate Item</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9' },
  content: { padding: 20, paddingBottom: 40 },
  heading: {
    fontSize: 24, fontWeight: 'bold', color: '#333',
    textAlign: 'center', marginBottom: 4,
  },
  subheading: {
    fontSize: 14, color: '#888',
    textAlign: 'center', marginBottom: 25,
  },
  label: {
    fontSize: 14, fontWeight: '600', color: '#555',
    marginBottom: 6, marginTop: 10,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    color: '#333',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  imagePicker: {
    marginTop: 8,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderStyle: 'dashed',
  },
  previewImage: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  imagePlaceholder: {
    height: 150,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholderIcon: { fontSize: 36, marginBottom: 8 },
  imagePlaceholderText: { fontSize: 14, color: '#999' },
  donateButton: {
    backgroundColor: '#e05a8d',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 30,
    elevation: 3,
    shadowColor: '#e05a8d',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  donateButtonDisabled: { opacity: 0.6 },
  donateButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
