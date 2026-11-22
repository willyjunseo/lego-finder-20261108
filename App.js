import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { fetch as expoFetch } from 'expo/fetch';
import { StatusBar } from 'expo-status-bar';


// ======================================================
// API SETTINGS
// ======================================================

const BRICKOGNIZE_PARTS_URL =
  'https://api.brickognize.com/predict/parts/?top_k_items=3';

const REBRICKABLE_API_KEY =
  process.env.EXPO_PUBLIC_REBRICKABLE_API_KEY;


// ======================================================
// APP
// ======================================================

export default function App() {

  // ----------------------------------------------------
  // SCREEN
  // ----------------------------------------------------
  //
  // start     = set number input
  // confirm   = confirm the LEGO set
  // recognize = photo / part recognition
  //

  const [screen, setScreen] = useState('start');


  // ----------------------------------------------------
  // LEGO SET
  // ----------------------------------------------------

  const [setNumber, setSetNumber] = useState('');
  const [setNumberError, setSetNumberError] = useState('');

  const [setInfo, setSetInfo] = useState(null);

  // Full inventory of parts inside the confirmed set
  const [setParts, setSetParts] = useState([]);

  const [isLoadingSet, setIsLoadingSet] = useState(false);
  const [isLoadingParts, setIsLoadingParts] = useState(false);


  // ----------------------------------------------------
  // PHOTO / PART RECOGNITION
  // ----------------------------------------------------

  const [selectedImage, setSelectedImage] = useState(null);
  const [recognizedPart, setRecognizedPart] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);


  // ----------------------------------------------------
  // MESSAGE MODAL
  // ----------------------------------------------------

  const [messageVisible, setMessageVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalMessage, setModalMessage] = useState('');


  // ----------------------------------------------------
  // RESET MODAL
  // ----------------------------------------------------

  const [resetVisible, setResetVisible] = useState(false);


  // ======================================================
  // COMMON MESSAGE FUNCTIONS
  // ======================================================

  function showMessage(title, message) {
    setModalTitle(title);
    setModalMessage(message);
    setMessageVisible(true);
  }


  function closeMessage() {
    setMessageVisible(false);
  }


  // ======================================================
  // SET NUMBER FORMAT
  // ======================================================

  function normalizeSetNumber(value) {

    const cleanNumber = value.trim();

    /*
      Rebrickable normally uses:

      75192-1

      If the user types:

      75192

      BrickBack converts it to:

      75192-1
    */

    if (cleanNumber.includes('-')) {
      return cleanNumber;
    }

    return `${cleanNumber}-1`;
  }


  // ======================================================
  // STEP 1
  // GET BASIC SET INFORMATION
  // ======================================================

  async function fetchSetInfo() {

    const enteredNumber = setNumber.trim();


    if (!enteredNumber) {

      setSetNumberError(
        'Please enter a LEGO set number.'
      );

      return;
    }


    if (!REBRICKABLE_API_KEY) {

      showMessage(
        'API key missing',
        'The Rebrickable API key could not be loaded.'
      );

      return;
    }


    const rebrickableSetNumber =
      normalizeSetNumber(enteredNumber);


    setIsLoadingSet(true);
    setSetNumberError('');
    setSetInfo(null);


    try {

      const response = await expoFetch(
        `https://rebrickable.com/api/v3/lego/sets/${rebrickableSetNumber}/`,
        {
          method: 'GET',

          headers: {
            Authorization: `key ${REBRICKABLE_API_KEY}`,
            Accept: 'application/json',
          },
        }
      );


      if (response.status === 404) {

        setSetNumberError(
          'We could not find that LEGO set.'
        );

        return;
      }


      if (!response.ok) {

        throw new Error(
          `Rebrickable set request failed: ${response.status}`
        );
      }


      const data = await response.json();


      console.log(
        'SET INFO:',
        data
      );


      setSetInfo(data);


      /*
        IMPORTANT:

        We DO NOT load the full parts list yet.

        First, the user checks that the set
        shown on screen is correct.
      */

      setScreen('confirm');


    } catch (error) {

      console.error(
        'SET INFO ERROR:',
        error
      );


      showMessage(
        'Could not load set',
        'BrickBack could not load the LEGO set. Please check your internet connection and try again.'
      );

    } finally {

      setIsLoadingSet(false);
    }
  }


  // ======================================================
  // STEP 2
  // USER CONFIRMS THE SET
  //
  // THEN LOAD THE FULL PARTS LIST
  // ======================================================

  async function confirmSet() {

    if (!setInfo?.set_num) {
      return;
    }


    setIsLoadingParts(true);


    try {

      let allParts = [];


      /*
        Rebrickable returns inventories in pages.

        "next" contains the URL of the next page.

        We keep loading pages until next becomes null.
      */

      let nextUrl =
        `https://rebrickable.com/api/v3/lego/sets/${setInfo.set_num}/parts/?page_size=1000`;


      while (nextUrl) {

        const response = await expoFetch(
          nextUrl,
          {
            method: 'GET',

            headers: {
              Authorization:
                `key ${REBRICKABLE_API_KEY}`,

              Accept: 'application/json',
            },
          }
        );


        if (!response.ok) {

          throw new Error(
            `Rebrickable parts request failed: ${response.status}`
          );
        }


        const data = await response.json();


        if (Array.isArray(data.results)) {

          allParts = [
            ...allParts,
            ...data.results,
          ];
        }


        nextUrl = data.next || null;
      }


      console.log(
        'TOTAL SET PART RECORDS:',
        allParts.length
      );


      console.log(
        'SET PARTS:',
        allParts
      );


      /*
        Save the complete parts inventory.

        BrickBack can now use this later
        when comparing a recognized part.
      */

      setSetParts(allParts);


      // Go to the existing part-recognition screen
      setScreen('recognize');


    } catch (error) {

      console.error(
        'PARTS LIST ERROR:',
        error
      );


      showMessage(
        'Could not load parts',
        'BrickBack found the set, but could not load its parts list. Please try again.'
      );

    } finally {

      setIsLoadingParts(false);
    }
  }


  // ======================================================
  // WRONG SET
  // ======================================================

  function chooseDifferentSet() {

    setSetInfo(null);
    setSetParts([]);

    setScreen('start');
  }


  // ======================================================
  // RESET EVERYTHING
  // ======================================================

  function resetApp() {

    setSetNumber('');
    setSetNumberError('');

    setSetInfo(null);
    setSetParts([]);

    setSelectedImage(null);
    setRecognizedPart(null);

    setResetVisible(false);

    setScreen('start');
  }


  // ======================================================
  // SELECT PHOTO
  // ======================================================

  async function handleSelectImage() {

    try {

      const result =
        await ImagePicker.launchImageLibraryAsync({

          mediaTypes: ['images'],

          allowsEditing: true,

          aspect: [1, 1],

          quality: 0.8,
        });


      if (
        result.canceled ||
        !result.assets?.[0]
      ) {
        return;
      }


      setSelectedImage(
        result.assets[0]
      );


      // Remove old recognition result
      setRecognizedPart(null);


    } catch (error) {

      console.error(
        'PHOTO ERROR:',
        error
      );


      showMessage(
        'Photo selection failed',
        'The photo could not be loaded. Please try again.'
      );
    }
  }


  // ======================================================
  // IDENTIFY LEGO PART
  // ======================================================

  async function handleRecognizePart() {

    if (!selectedImage?.uri) {

      showMessage(
        'Photo required',
        'Please select a photo of the LEGO piece first.'
      );

      return;
    }


    if (isAnalyzing) {
      return;
    }


    setIsAnalyzing(true);
    setRecognizedPart(null);


    try {

      /*
        Convert the selected photo URI
        into a File object.
      */

      const imageFile =
        new File(selectedImage.uri);


      /*
        FormData lets us send
        the image file to Brickognize.
      */

      const formData =
        new FormData();


      formData.append(
        'query_image',
        imageFile
      );


      const response =
        await expoFetch(
          BRICKOGNIZE_PARTS_URL,
          {
            method: 'POST',

            headers: {
              Accept: 'application/json',
            },

            body: formData,
          }
        );


      if (!response.ok) {

        throw new Error(
          `Brickognize request failed: ${response.status}`
        );
      }


      const data =
        await response.json();


      /*
        Brickognize returns several candidates.

        For now we use the highest-scoring one.
      */

      const topCandidate =
        Array.isArray(data.items)
          ? data.items[0]
          : null;


      if (!topCandidate) {

        showMessage(
          'No part found',
          'BrickBack could not identify a LEGO piece in this photo. Try another photo with the piece clearly visible.'
        );

        return;
      }


      console.log(
        'RECOGNIZED PART:',
        topCandidate
      );


      setRecognizedPart(
        topCandidate
      );


    } catch (error) {

      console.error(
        'RECOGNITION ERROR:',
        error
      );


      showMessage(
        'Recognition failed',
        'There was a problem analyzing the photo. Please try again.'
      );

    } finally {

      setIsAnalyzing(false);
    }
  }


  // ======================================================
  // CHECK IF RECOGNIZED PART IS INSIDE THE SET
  // ======================================================

  function getRecognizedPartMatch() {

   function getRecognizedPartMatch() {
  // 아직 부품을 인식하지 않았다면 비교하지 않는다.
  if (!recognizedPart?.id) {
    return null;
  }

  // Brickognize가 찾은 부품 번호
  const recognizedPartNumber = String(recognizedPart.id);

  // 입력한 LEGO 세트의 전체 부품 중
  // 같은 부품 번호를 가진 것만 찾는다.
  const matchingParts = setParts.filter((item) => {
    const setPartNumber = String(item?.part?.part_num);

    return setPartNumber === recognizedPartNumber;
  });

  // 같은 부품 번호가 하나도 없다면
  if (matchingParts.length === 0) {
    return {
      found: false,
      quantity: 0,
      spareQuantity: 0,
    };
  }

  // 실제 조립에 사용되는 부품 개수
  const quantity = matchingParts
    .filter((item) => !item.is_spare)
    .reduce((total, item) => {
      return total + (Number(item.quantity) || 0);
    }, 0);

  // 여분(spare) 부품 개수
  const spareQuantity = matchingParts
    .filter((item) => item.is_spare)
    .reduce((total, item) => {
      return total + (Number(item.quantity) || 0);
    }, 0);

  return {
    found: quantity > 0,
    quantity: quantity,
    spareQuantity: spareQuantity,
  };
}

  const recognizedPartMatch =
    getRecognizedPartMatch();


  // ======================================================
  // OPEN EXTERNAL PART INFORMATION
  // ======================================================

  async function handleOpenPartLink() {

    const externalSites =
      recognizedPart?.external_sites;


    if (
      !Array.isArray(externalSites) ||
      externalSites.length === 0
    ) {

      showMessage(
        'No part information',
        'No external information page is available for this part.'
      );

      return;
    }


    const brickLinkSite =
      externalSites.find(
        (site) =>
          site.name?.toLowerCase() ===
          'bricklink'
      );


    const selectedSite =
      brickLinkSite ||
      externalSites[0];


    try {

      await Linking.openURL(
        selectedSite.url
      );


    } catch (error) {

      console.error(
        'LINK ERROR:',
        error
      );


      showMessage(
        'Could not open page',
        'The part information page could not be opened.'
      );
    }
  }


  // ======================================================
  // START SCREEN
  // ======================================================

  function renderStartScreen() {

    return (

      <View style={styles.centerScreen}>

        <Text style={styles.brand}>
          BrickBack
        </Text>


        <Text style={styles.bigTitle}>
          Enter your LEGO set number to start
        </Text>


        <Text style={styles.description}>
          BrickBack will find your LEGO set before identifying the loose piece.
        </Text>


        <TextInput
          style={styles.input}

          value={setNumber}

          onChangeText={(text) => {

            setSetNumber(text);
            setSetNumberError('');
          }}

          placeholder="Example: 75192"

          placeholderTextColor="#98A2B3"

          keyboardType="number-pad"

          returnKeyType="done"

          editable={!isLoadingSet}

          onSubmitEditing={
            fetchSetInfo
          }
        />


        {setNumberError ? (

          <Text style={styles.errorText}>
            {setNumberError}
          </Text>

        ) : null}


        <Pressable
          style={[
            styles.primaryButton,

            isLoadingSet &&
              styles.disabledButton,
          ]}

          onPress={fetchSetInfo}

          disabled={isLoadingSet}
        >

          {isLoadingSet ? (

            <View style={styles.loadingRow}>

              <ActivityIndicator
                color="#FFFFFF"
                size="small"
              />

              <Text
                style={styles.primaryButtonText}
              >
                Finding set...
              </Text>

            </View>

          ) : (

            <Text
              style={styles.primaryButtonText}
            >
              Continue
            </Text>

          )}

        </Pressable>

      </View>
    );
  }


  // ======================================================
  // SET CONFIRMATION SCREEN
  // ======================================================

  function renderConfirmationScreen() {

    if (!setInfo) {
      return null;
    }


    return (

      <ScrollView
        contentContainerStyle={
          styles.confirmContent
        }

        showsVerticalScrollIndicator={
          false
        }
      >

        <Text style={styles.brand}>
          BrickBack
        </Text>


        <Text style={styles.bigTitle}>
          Is this your LEGO set?
        </Text>


        {setInfo.set_img_url ? (

          <Image
            source={{
              uri: setInfo.set_img_url,
            }}

            style={styles.confirmImage}

            resizeMode="contain"
          />

        ) : null}


        <View style={styles.setCard}>

          <Text style={styles.setName}>
            {setInfo.name}
          </Text>


          <View style={styles.infoRow}>

            <Text style={styles.infoLabel}>
              Set number
            </Text>

            <Text style={styles.infoValue}>
              {setInfo.set_num}
            </Text>

          </View>


          <View style={styles.infoRow}>

            <Text style={styles.infoLabel}>
              Pieces
            </Text>

            <Text style={styles.infoValue}>
              {setInfo.num_parts}
            </Text>

          </View>


          <View style={styles.infoRow}>

            <Text style={styles.infoLabel}>
              Year
            </Text>

            <Text style={styles.infoValue}>
              {setInfo.year}
            </Text>

          </View>

        </View>


        <Pressable
          style={[
            styles.primaryButton,

            isLoadingParts &&
              styles.disabledButton,
          ]}

          onPress={confirmSet}

          disabled={isLoadingParts}
        >

          {isLoadingParts ? (

            <View style={styles.loadingRow}>

              <ActivityIndicator
                color="#FFFFFF"
                size="small"
              />

              <Text
                style={styles.primaryButtonText}
              >
                Loading set data...
              </Text>

            </View>

          ) : (

            <Text
              style={styles.primaryButtonText}
            >
              Confirm
            </Text>

          )}

        </Pressable>


        <Pressable
          style={styles.secondaryButton}

          onPress={chooseDifferentSet}

          disabled={isLoadingParts}
        >

          <Text
            style={styles.secondaryButtonText}
          >
            This is not my set
          </Text>

        </Pressable>

      </ScrollView>
    );
  }


  // ======================================================
  // PART RECOGNITION SCREEN
  // ======================================================

  function renderRecognitionScreen() {

    return (

      <ScrollView
        contentContainerStyle={
          styles.content
        }

        showsVerticalScrollIndicator={
          false
        }
      >


        {/* TOP BAR */}

        <View style={styles.topRow}>

          <View>

            <Text style={styles.brandSmall}>
              BrickBack
            </Text>

            <Text style={styles.currentSet}>
              Set {setInfo?.set_num}
            </Text>

          </View>


          <Pressable
            onPress={() =>
              setResetVisible(true)
            }
          >

            <Text style={styles.startOver}>
              Start over
            </Text>

          </Pressable>

        </View>


        {/* CONFIRMED SET SUMMARY */}

        {setInfo ? (

          <View style={styles.smallSetCard}>

            {setInfo.set_img_url ? (

              <Image
                source={{
                  uri: setInfo.set_img_url,
                }}

                style={styles.smallSetImage}

                resizeMode="contain"
              />

            ) : null}


            <View style={styles.smallSetInfo}>

              <Text style={styles.smallSetName}>
                {setInfo.name}
              </Text>

              <Text style={styles.smallSetMeta}>
                {setInfo.num_parts} pieces
              </Text>

              <Text style={styles.smallSetMeta}>
                {setParts.length} inventory records loaded
              </Text>

            </View>

          </View>

        ) : null}


        {/* PHOTO SECTION */}

        <Text style={styles.sectionTitle}>
          Find Your LEGO Piece
        </Text>


        <Text style={styles.description}>
          Select a clear photo of the loose piece.
        </Text>


        <View style={styles.imageFrame}>

          {selectedImage ? (

            <Image
              source={{
                uri: selectedImage.uri,
              }}

              style={styles.selectedImage}

              resizeMode="cover"
            />

          ) : (

            <View
              style={styles.imagePlaceholder}
            >

              <Text
                style={styles.placeholderTitle}
              >
                No photo selected
              </Text>


              <Text
                style={styles.placeholderText}
              >
                Place the LEGO piece on a plain surface with good lighting.
              </Text>

            </View>

          )}

        </View>


        <Pressable
          style={styles.secondaryButton}

          onPress={handleSelectImage}

          disabled={isAnalyzing}
        >

          <Text
            style={styles.secondaryButtonText}
          >

            {selectedImage
              ? 'Choose Another Photo'
              : 'Choose Photo'}

          </Text>

        </Pressable>


        <Pressable
          style={[
            styles.primaryButton,

            (!selectedImage ||
              isAnalyzing) &&
              styles.disabledButton,
          ]}

          onPress={
            handleRecognizePart
          }

          disabled={
            !selectedImage ||
            isAnalyzing
          }
        >

          {isAnalyzing ? (

            <View style={styles.loadingRow}>

              <ActivityIndicator
                color="#FFFFFF"
                size="small"
              />

              <Text
                style={styles.primaryButtonText}
              >
                Identifying part...
              </Text>

            </View>

          ) : (

            <Text
              style={styles.primaryButtonText}
            >
              Identify Part
            </Text>

          )}

        </Pressable>


        {/* RESULT */}

        {recognizedPart ? (

          <View style={styles.resultCard}>

            <Text style={styles.resultLabel}>
              Best match
            </Text>


            <View style={styles.resultContent}>

              <Image
                source={{
                  uri: recognizedPart.img_url,
                }}

                style={styles.resultImage}

                resizeMode="contain"
              />


              <View style={styles.resultDetails}>

                <Text
                  style={styles.partName}
                  numberOfLines={3}
                >
                  {recognizedPart.name}
                </Text>


                <Text style={styles.partMeta}>
                  Part number: {recognizedPart.id}
                </Text>


                <Text style={styles.partMeta}>
                  Match: {Math.round(
                    recognizedPart.score * 100
                  )}%
                </Text>

              </View>

            </View>


            {/* SET MATCH */}

            {recognizedPartMatch ? (

            recognizedPartMatch.found ? (

  <View style={styles.matchSuccess}>

    <Text style={styles.matchTitle}>
      ✓ This part is in your set
    </Text>

    <Text style={styles.matchText}>
      Quantity used in this set: {recognizedPartMatch.quantity}
    </Text>

    {recognizedPartMatch.spareQuantity > 0 ? (
      <Text style={styles.matchText}>
        Extra spare pieces: {recognizedPartMatch.spareQuantity}
      </Text>
    ) : null}

  </View>

) : (

  <View style={styles.matchWarning}>

    <Text style={styles.matchTitle}>
      ✕ This part was not found in your set
    </Text>

    <Text style={styles.matchText}>
      No matching part number was found in this set.
    </Text>

  </View>

)

            ) : null}


            <Pressable
              style={styles.linkButton}

              onPress={
                handleOpenPartLink
              }
            >

              <Text
                style={styles.linkButtonText}
              >
                View Part Details
              </Text>

            </Pressable>

          </View>

        ) : null}

      </ScrollView>
    );
  }


  // ======================================================
  // MAIN RETURN
  // ======================================================

  return (

    <View style={styles.screen}>

      <StatusBar style="dark" />


      {screen === 'start' &&
        renderStartScreen()}


      {screen === 'confirm' &&
        renderConfirmationScreen()}


      {screen === 'recognize' &&
        renderRecognitionScreen()}


      {/* MESSAGE MODAL */}

      <Modal
        visible={messageVisible}

        transparent

        animationType="fade"

        onRequestClose={
          closeMessage
        }
      >

        <View style={styles.modalOverlay}>

          <View style={styles.modalContent}>

            <Text style={styles.modalTitle}>
              {modalTitle}
            </Text>


            <Text style={styles.modalMessage}>
              {modalMessage}
            </Text>


            <Pressable
              style={styles.modalButton}

              onPress={closeMessage}
            >

              <Text
                style={styles.modalButtonText}
              >
                OK
              </Text>

            </Pressable>

          </View>

        </View>

      </Modal>


      {/* RESET MODAL */}

      <Modal
        visible={resetVisible}

        transparent

        animationType="fade"

        onRequestClose={() =>
          setResetVisible(false)
        }
      >

        <View style={styles.modalOverlay}>

          <View style={styles.modalContent}>

            <Text style={styles.modalTitle}>
              Start over?
            </Text>


            <Text style={styles.modalMessage}>
              Your current set, photo, and recognition result will be cleared.
            </Text>


            <Pressable
              style={styles.modalButton}

              onPress={resetApp}
            >

              <Text
                style={styles.modalButtonText}
              >
                Start Over
              </Text>

            </Pressable>


            <Pressable
              style={styles.cancelButton}

              onPress={() =>
                setResetVisible(false)
              }
            >

              <Text
                style={styles.cancelButtonText}
              >
                Cancel
              </Text>

            </Pressable>

          </View>

        </View>

      </Modal>

    </View>
  );
}


// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({

  screen: {
    flex: 1,
    backgroundColor: '#F5F6F8',
  },


  centerScreen: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },


  confirmContent: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 50,
  },


  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingTop: 64,
    paddingHorizontal: 24,
    paddingBottom: 50,
  },


  brand: {
    color: '#2563EB',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 26,
  },


  brandSmall: {
    color: '#172033',
    fontSize: 20,
    fontWeight: '800',
  },


  bigTitle: {
    color: '#172033',
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },


  sectionTitle: {
    color: '#172033',
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 8,
  },


  description: {
    color: '#667085',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },


  input: {
    width: '100%',
    height: 58,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: '#CBD2DC',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    color: '#172033',
    fontSize: 18,
    textAlign: 'center',
  },


  errorText: {
    color: '#D92D20',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 10,
  },


  primaryButton: {
    width: '100%',
    marginTop: 16,
    paddingVertical: 15,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
  },


  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },


  disabledButton: {
    backgroundColor: '#AAB7CF',
  },


  secondaryButton: {
    width: '100%',
    marginTop: 12,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#CBD2DC',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },


  secondaryButtonText: {
    color: '#344054',
    fontSize: 16,
    fontWeight: '600',
  },


  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },


  // CONFIRM SCREEN

  confirmImage: {
    width: '100%',
    height: 260,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginTop: 12,
    marginBottom: 18,
  },


  setCard: {
    width: '100%',
    padding: 20,
    borderWidth: 1,
    borderColor: '#E1E5EC',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },


  setName: {
    color: '#172033',
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 18,
  },


  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#EEF0F3',
  },


  infoLabel: {
    color: '#667085',
    fontSize: 15,
  },


  infoValue: {
    color: '#172033',
    fontSize: 15,
    fontWeight: '600',
  },


  // TOP BAR

  topRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },


  currentSet: {
    color: '#667085',
    fontSize: 13,
    marginTop: 3,
  },


  startOver: {
    color: '#2563EB',
    fontSize: 14,
    fontWeight: '600',
  },


  // SMALL SET CARD

  smallSetCard: {
    width: '100%',
    padding: 14,
    borderWidth: 1,
    borderColor: '#E1E5EC',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 26,
  },


  smallSetImage: {
    width: 90,
    height: 75,
    backgroundColor: '#F7F8FA',
    borderRadius: 10,
  },


  smallSetInfo: {
    flex: 1,
    marginLeft: 14,
  },


  smallSetName: {
    color: '#172033',
    fontSize: 16,
    fontWeight: '700',
  },


  smallSetMeta: {
    color: '#667085',
    fontSize: 12,
    marginTop: 4,
  },


  // PHOTO

  imageFrame: {
    width: '100%',
    aspectRatio: 1.35,
    overflow: 'hidden',
    borderRadius: 18,
    backgroundColor: '#E9ECF1',
  },


  selectedImage: {
    width: '100%',
    height: '100%',
  },


  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },


  placeholderTitle: {
    color: '#344054',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },


  placeholderText: {
    marginTop: 7,
    color: '#8A94A6',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },


  // RESULT

  resultCard: {
    width: '100%',
    marginTop: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E1E5EC',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },


  resultLabel: {
    color: '#667085',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 14,
  },


  resultContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },


  resultImage: {
    width: 92,
    height: 92,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },


  resultDetails: {
    flex: 1,
    marginLeft: 16,
  },


  partName: {
    color: '#172033',
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
  },


  partMeta: {
    color: '#667085',
    fontSize: 14,
    marginTop: 5,
  },


  matchSuccess: {
    marginTop: 18,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#ECFDF3',
  },


  matchWarning: {
    marginTop: 18,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#FFF7ED',
  },


  matchTitle: {
    color: '#172033',
    fontSize: 15,
    fontWeight: '700',
  },


  matchText: {
    color: '#667085',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },


  linkButton: {
    width: '100%',
    marginTop: 18,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#2563EB',
    borderRadius: 10,
    alignItems: 'center',
  },


  linkButtonText: {
    color: '#2563EB',
    fontSize: 15,
    fontWeight: '600',
  },


  // MODAL

  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },


  modalContent: {
    width: '100%',
    maxWidth: 340,
    padding: 24,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },


  modalTitle: {
    color: '#172033',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },


  modalMessage: {
    marginTop: 10,
    color: '#667085',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },


  modalButton: {
    width: '100%',
    marginTop: 22,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
  },


  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },


  cancelButton: {
    width: '100%',
    marginTop: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },


  cancelButtonText: {
    color: '#667085',
    fontSize: 15,
    fontWeight: '600',
  },
});
}