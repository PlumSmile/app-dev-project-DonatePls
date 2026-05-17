import React, { useState, useEffect, useCallback, useContext } from 'react';
import { View, Text, TouchableOpacity, Image, TextInput, StyleSheet, ActivityIndicator, FlatList, Platform, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import API_URL, { BASE_URL } from '../api/config';
import { ReviewsContext } from '../../App';
import showAlert from '../utils/alert';

export default function ReviewScreen({ navigation }) {
  const { addLocalReview } = useContext(ReviewsContext);
  const [image, setImage] = useState(null);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [reviewsLoading, setReviewsLoading] = useState(true);

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    let result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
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

  const submitReview = async () => {
    if (!image) {
      showAlert('Error', 'Please attach a photo as proof of impact');
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('comment', comment);
    formData.append('order_id', 'demo_order');

    try {
      if (image) {
        let filename = image.split('/').pop() || 'photo.jpg';
        if (filename.length > 100 || filename.startsWith('data:')) {
          filename = 'photo.jpg';
        }

        const match = /\.(\w+)$/.exec(filename);
        let type = match ? `image/${match[1].toLowerCase()}` : `image/jpeg`;
        if (type === 'image/jpg') type = 'image/jpeg';

        if (Platform.OS === 'web') {
          try {
            const blob = await getBlobFromUri(image);
            formData.append('photo', blob, filename);
          } catch (e) {
            console.error("Image processing error:", e);
            showAlert('Error', 'Failed to process image: ' + e.message);
            setLoading(false);
            return;
          }
        } else {
          formData.append('photo', { uri: image, name: filename, type });
        }
      }
    } catch (e) {
      showAlert('Error', 'Error preparing form data');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/upload_review`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (data.success) {
        setImage(null);
        setComment('');
        showAlert('Success', 'You have posted your review ⭐', () => navigation.goBack());
      } else {
        showAlert('Error', data.error || 'Upload failed');
      }
    } catch (error) {
      console.warn('Backend unreachable, saving locally:', error.message);
      addLocalReview({
        _id: `local_review_${Date.now()}`,
        comment: comment,
        rating: 5,
        localImageUri: image || null
      });
      showAlert('Success', 'You have posted your review ⭐', () => navigation.goBack());
    } finally {
      setLoading(false);
    }
  };

  const renderReviewItem = ({ item }) => (
    <View style={styles.reviewCard}>
      {item.photo_path ? (
        <Image
          source={{ uri: `${BASE_URL}/uploads/${item.photo_path}` }}
          style={styles.reviewImage}
        />
      ) : null}
      <View style={styles.reviewContent}>
        <Text style={styles.reviewComment}>
          {item.comment || 'No comment'}
        </Text>
        <Text style={styles.reviewMeta}>
          ⭐ Rating: {item.rating || 5}
        </Text>
      </View>
    </View>
  );

  const listHeader = (
    <View style={styles.formContainer}>
      <Text style={styles.title}>Show Us the Impact!</Text>
      <Text style={styles.subtitle}>Take a photo of the item you received.</Text>

      <View style={styles.imageButtons}>
        <TouchableOpacity style={styles.cameraBtn} onPress={takePhoto}>
          <Text style={styles.btnText}>📷 Take Photo</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.galleryBtn} onPress={pickImage}>
          <Text style={styles.btnText}>🖼️ Gallery</Text>
        </TouchableOpacity>
      </View>

      {image ? (
        <Image source={{ uri: image }} style={styles.preview} />
      ) : (
        <View style={styles.imagePlaceholder}>
          <Text style={styles.placeholderText}>No image selected</Text>
        </View>
      )}

      <TextInput
        style={styles.input}
        placeholder="Say thank you or share your story..."
        multiline
        value={comment}
        onChangeText={setComment}
      />

      <TouchableOpacity
        style={styles.submitBtn}
        onPress={submitReview}
        disabled={loading}
      >
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Post Review</Text>}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.toggleReviewsBtn}
        onPress={() => navigation.navigate('AllReviews')}
      >
        <Text style={styles.toggleReviewsBtnText}>See Reviews</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {listHeader}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#f9f9f9',
    flexGrow: 1,
  },
  formContainer: {
    alignItems: 'center',
  },
  title: { fontSize: 24, fontWeight: 'bold', color: '#e05a8d', marginBottom: 5 },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 20, textAlign: 'center' },
  imageButtons: { flexDirection: 'row', width: '100%', justifyContent: 'space-around', marginBottom: 20 },
  cameraBtn: { backgroundColor: '#333', padding: 12, borderRadius: 8, flex: 0.45, alignItems: 'center' },
  galleryBtn: { backgroundColor: '#555', padding: 12, borderRadius: 8, flex: 0.45, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold' },
  preview: { width: '100%', height: 200, borderRadius: 12, marginBottom: 20 },
  imagePlaceholder: {
    width: '100%', height: 200, backgroundColor: '#eee', borderRadius: 12,
    marginBottom: 20, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: '#ddd', borderStyle: 'dashed',
  },
  placeholderText: { color: '#999' },
  input: {
    width: '100%', backgroundColor: '#fff', padding: 15, borderRadius: 8,
    height: 100, textAlignVertical: 'top', marginBottom: 20,
    borderWidth: 1, borderColor: '#eee',
  },
  submitBtn: { backgroundColor: '#e05a8d', width: '100%', padding: 15, borderRadius: 8, alignItems: 'center' },
  submitBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },

  // Reviews section
  reviewsSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 30,
    marginBottom: 15,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  reviewsSectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  noReviewsText: {
    textAlign: 'center',
    color: '#999',
    fontSize: 14,
    marginBottom: 20,
  },
  reviewCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  reviewImage: {
    width: '100%',
    height: 180,
  },
  reviewContent: {
    padding: 12,
  },
  reviewComment: {
    fontSize: 15,
    color: '#333',
    marginBottom: 6,
  },
  reviewMeta: {
    fontSize: 13,
    color: '#888',
  },
  toggleReviewsBtn: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e05a8d',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    marginBottom: 20,
    marginTop: 20,
    alignItems: 'center',
  },
  toggleReviewsBtnText: {
    color: '#e05a8d',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
