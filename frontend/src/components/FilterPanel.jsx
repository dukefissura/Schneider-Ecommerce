import { useState, useEffect } from 'react';
import './FilterPanel.css';

export default function FilterPanel({ onFiltersChange, categories = [] }) {
  const [filters, setFilters] = useState({
    search: '',
    categoryId: '',
    minPrice: '',
    maxPrice: '',
    minRating: '',
    sortBy: 'newest'
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const newFilters = { ...filters, [name]: value };
    setFilters(newFilters);
  };

  const handleApplyFilters = () => {
    onFiltersChange(filters);
  };

  const handleReset = () => {
    const emptyFilters = {
      search: '',
      categoryId: '',
      minPrice: '',
      maxPrice: '',
      minRating: '',
      sortBy: 'newest'
    };
    setFilters(emptyFilters);
    onFiltersChange(emptyFilters);
  };

  return (
    <div className="filter-panel">
      <div className="filter-header">
        <h3>Filtros</h3>
        <button className="btn-reset" onClick={handleReset}>
          Limpar
        </button>
      </div>

      {/* Busca */}
      <div className="filter-group">
        <label htmlFor="search">Buscar</label>
        <input
          id="search"
          type="text"
          name="search"
          placeholder="Nome ou descrição..."
          value={filters.search}
          onChange={handleInputChange}
          className="filter-input"
        />
      </div>

      {/* Categoria */}
      {categories.length > 0 && (
        <div className="filter-group">
          <label htmlFor="category">Categoria</label>
          <select
            id="category"
            name="categoryId"
            value={filters.categoryId}
            onChange={handleInputChange}
            className="filter-select"
          >
            <option value="">Todas as categorias</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Preço */}
      <div className="filter-group">
        <label>Faixa de Preço</label>
        <div className="price-range">
          <input
            type="number"
            name="minPrice"
            placeholder="Min"
            value={filters.minPrice}
            onChange={handleInputChange}
            className="filter-input price-input"
            min="0"
          />
          <span>-</span>
          <input
            type="number"
            name="maxPrice"
            placeholder="Max"
            value={filters.maxPrice}
            onChange={handleInputChange}
            className="filter-input price-input"
            min="0"
          />
        </div>
      </div>

      {/* Rating */}
      <div className="filter-group">
        <label>Avaliação Mínima</label>
        <select
          name="minRating"
          value={filters.minRating}
          onChange={handleInputChange}
          className="filter-select"
        >
          <option value="">Qualquer avaliação</option>
          <option value="1">⭐ 1+ estrela</option>
          <option value="2">⭐⭐ 2+ estrelas</option>
          <option value="3">⭐⭐⭐ 3+ estrelas</option>
          <option value="4">⭐⭐⭐⭐ 4+ estrelas</option>
          <option value="5">⭐⭐⭐⭐⭐ 5 estrelas</option>
        </select>
      </div>

      {/* Ordenação */}
      <div className="filter-group">
        <label htmlFor="sortBy">Ordenar por</label>
        <select
          id="sortBy"
          name="sortBy"
          value={filters.sortBy}
          onChange={handleInputChange}
          className="filter-select"
        >
          <option value="newest">Mais recente</option>
          <option value="price-asc">Menor preço</option>
          <option value="price-desc">Maior preço</option>
          <option value="rating">Mais avaliado</option>
          <option value="popular">Mais popular</option>
        </select>
      </div>

      {/* Botões */}
      <button className="btn-apply" onClick={handleApplyFilters}>
        Aplicar Filtros
      </button>
    </div>
  );
}
