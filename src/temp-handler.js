// Handle AI suggestion selection
const handleSelectSuggestion = (selectedSuggestion) => {
    if (currentField) {
        updateField(currentField, selectedSuggestion);
        toast.success('AI suggestion applied!');
    }
    setShowAISuggestionModal(false);
    setCurrentField(null);
    setOriginalContent('');
    setAiSuggestions([]);
};
