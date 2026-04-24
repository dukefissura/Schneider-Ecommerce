import React, { useState, useEffect, useContext } from 'react';
import { FaChevronLeft, FaChevronRight, FaImage, FaTimes, FaPlus } from 'react-icons/fa';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import ImageWithFallback from './ImageWithFallback';
import './ProductGallery.css';

export default function ProductGallery({ productId, images: initialImages = [], onImagesChange }) {
  const { user } = useContext(AuthContext);
  const isAdmin = user?.role === 'admin';
  
  const [images, setImages] = useState(initialImages || []);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    if (initialImages?.length > 0) {
      setImages(initialImages);
      setSelectedIndex(0);
    }
  }, [initialImages]);

  // Carregar imagens do servidor quando o productId muda
  useEffect(() => {
    if (productId) {
      fetchImages();
    }
  }, [productId]);

  const fetchImages = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/products/${productId}/images`);
      const fetchedImages = Array.isArray(response.data) ? response.data : [];
      setImages(fetchedImages);
      if (fetchedImages.length > 0) {
        setSelectedIndex(0);
      }
    } catch (error) {
      console.error('❌ Failed to fetch images:', error);
      setImages([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePrevious = () => {
    setSelectedIndex(prev => (prev - 1 + images.length) % images.length);
  };

  const handleNext = () => {
    setSelectedIndex(prev => (prev + 1) % images.length);
  };

  const handleThumbnailClick = (index) => {
    setSelectedIndex(index);
  };

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePos({ x, y });
    setZoomLevel(1.3);
  };

  const handleMouseLeave = () => {
    setZoomLevel(1);
    setIsHovered(false);
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    try {
      const formData = new FormData();
      files.forEach(file => {
        formData.append('images', file);
      });

      console.log('Uploading', files.length, 'images...');
      const response = await api.post(`/products/${productId}/images`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      // Aguardar um pouco para garantir que o servidor processou tudo
      await new Promise(resolve => setTimeout(resolve, 500));

      // Recarregar todas as imagens do servidor
      const { data: freshImages } = await api.get(`/products/${productId}/images`);
      
      const validImages = Array.isArray(freshImages) ? freshImages : [];
      setImages(validImages);
      setSelectedIndex(0);
      
      if (onImagesChange) {
        onImagesChange(validImages);
      }
    } catch (error) {
      console.error('❌ Upload error:', error);
      // Não limpar as imagens em caso de erro - manter as existentes
    } finally {
      setUploading(false);
      // Limpar o input para permitir fazer upload da mesma imagem novamente
      e.target.value = '';
    }
  };

  const handleDeleteImage = async (imageId, index) => {
    if (!window.confirm('Tem certeza que deseja remover esta imagem?')) return;

    try {
      await api.delete(`/products/${productId}/images/${imageId}`);
      
      // Recarregar todas as imagens para sincronizar
      const { data: freshImages } = await api.get(`/products/${productId}/images`);
      
      const validImages = Array.isArray(freshImages) ? freshImages : [];
      setImages(validImages);
      
      // Ajustar índice selecionado se necessário
      if (validImages.length === 0) {
        setSelectedIndex(0);
      } else if (selectedIndex >= validImages.length) {
        setSelectedIndex(validImages.length - 1);
      }
      
      if (onImagesChange) {
        onImagesChange(validImages);
      }
    } catch (error) {
      console.error('❌ Failed to delete image:', error);
    }
  };

  const currentImage = images[selectedIndex];

  // AutoPlay - Transição automática de imagens
  useEffect(() => {
    if (images.length <= 1 || isHovered) {
      return; // Não fazer autoplay se só 1 imagem ou mouse hovering
    }

    const autoPlayTimer = setInterval(() => {
      setFadeOut(true);
      setTimeout(() => {
        setSelectedIndex(prev => (prev + 1) % images.length);
        setFadeOut(false);
      }, 300); // Tempo do fade out
    }, 3000); // Muda a cada 3 segundos

    return () => clearInterval(autoPlayTimer);
  }, [images.length, isHovered]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.key === 'ArrowLeft') handlePrevious();
      if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [images.length]);

  return (
    <div className="product-gallery">
      {/* Main Image */}
      <div className="gallery-main">
        {loading ? (
          <div className="gallery-loading">
            <div className="spinner"></div>
            <p>Carregando imagens...</p>
          </div>
        ) : images.length === 0 ? (
          <div className="gallery-placeholder">
            <FaImage size={48} />
            <p>Sem imagens disponíveis</p>
          </div>
        ) : (
          <div 
            className="gallery-container"
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={handleMouseLeave}
          >
            {currentImage ? (
              <div className={`image-wrapper ${fadeOut ? 'slide-out' : 'slide-in'}`}>
                <ImageWithFallback
                  src={currentImage.imageUrl}
                  alt={currentImage.altText || 'Product image'}
                  width={500}
                  height={500}
                  className="main-image"
                  style={{
                    transform: `scale(${zoomLevel})`,
                    transformOrigin: `${mousePos.x}% ${mousePos.y}%`
                  }}
                />
              </div>
            ) : (
              <div className="gallery-placeholder">
                <FaImage size={48} />
                <p>Imagem não disponível</p>
              </div>
            )}

            {images.length > 1 && (
              <>
                <button
                  className="gallery-nav gallery-prev"
                  onClick={handlePrevious}
                  aria-label="Imagem anterior"
                >
                  <FaChevronLeft />
                </button>
                <button
                  className="gallery-nav gallery-next"
                  onClick={handleNext}
                  aria-label="Próxima imagem"
                >
                  <FaChevronRight />
                </button>
              </>
            )}

            {images.length > 1 && (
              <div className="gallery-counter">
                {selectedIndex + 1} / {images.length}
              </div>
            )}

            {/* Progress Dots */}
            {images.length > 1 && (
              <div className="gallery-dots">
                {images.map((_, index) => (
                  <button
                    key={index}
                    className={`dot ${index === selectedIndex ? 'active' : ''}`}
                    onClick={() => setSelectedIndex(index)}
                    aria-label={`Ir para imagem ${index + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Thumbnails Carousel */}
      {images.length > 1 && (
        <div className="gallery-thumbnails-wrapper">
          <div className="gallery-thumbnails">
            {images.map((image, index) => (
              <div
                key={image.id || index}
                className={`thumbnail-container ${index === selectedIndex ? 'active' : ''}`}
              >
                <button
                  className="thumbnail"
                  onClick={() => handleThumbnailClick(index)}
                  aria-label={`Selecionar imagem ${index + 1}`}
                >
                  <ImageWithFallback
                    src={image.imageUrl}
                    alt={`Thumbnail ${index + 1}`}
                    width={80}
                    height={80}
                  />
                  {image.isPrimary && <span className="primary-badge">Principal</span>}
                </button>
                {productId && isAdmin && (
                  <button
                    className="delete-thumbnail"
                    onClick={() => handleDeleteImage(image.id, index)}
                    aria-label="Remover imagem"
                  >
                    <FaTimes />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upload Section */}
      {productId && isAdmin && (
        <div className="gallery-upload">
          <label className="upload-button">
            <FaPlus /> Adicionar Imagens
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleImageUpload}
              disabled={uploading}
              style={{ display: 'none' }}
            />
          </label>
          {uploading && <p className="uploading-text">Enviando imagens...</p>}
        </div>
      )}
    </div>
  );
}
