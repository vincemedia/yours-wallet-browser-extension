import {
  DEFAULT_ACCOUNT,
  addressPrefixOf,
  chainOf,
  defaultStorageConfig,
  CHROME_STORAGE_OBJECT_VERSION,
  ACCOUNT_DATA_VERSION,
} from '../utils/constants';
import { decrypt, encrypt, generateRandomSalt } from '../utils/crypto';
import { derivePassKey } from './passKey';
import { NetWork } from './types/provider.types';
import { getKeys, getKeysFromWifs, Keys } from '../utils/keys';
import { ChromeStorageService } from './ChromeStorage.service';
import { SupportedWalletImports, WifKeys } from './types/keys.types';
import { PrivateKey, Utils } from '@bsv/sdk';
import { importPaths } from '../utils/walletImport';

export class AccountConflict extends Error {}

export class KeysService {
  bsvAddress: string;
  ordAddress: string;
  identityAddress: string;
  bsvPubKey: string;
  ordPubKey: string;
  identityPubKey: string;
  constructor(private readonly chromeStorageService: ChromeStorageService) {
    this.bsvAddress = '';
    this.ordAddress = '';
    this.identityAddress = '';
    this.bsvPubKey = '';
    this.ordPubKey = '';
    this.identityPubKey = '';
  }

  private storeEncryptedKeys = async (
    passKey: string,
    salt: string,
    keys: Keys,
    encryptedKeys: string,
    network: NetWork,
    newWallet: boolean,
  ) =>
    navigator.locks.request('yours-create-account', async () => {
      const currentChromeObj = await this.chromeStorageService.getAndSetStorage();
      const totalAccounts = this.chromeStorageService.getAllAccounts().length;
      const accountNumber = currentChromeObj?.accountNumber ? currentChromeObj.accountNumber + 1 : totalAccounts + 1;
      if (currentChromeObj?.accounts?.[keys.identityAddress]) {
        throw new AccountConflict('This deck is already in your wallet.');
      }
      if (
        (newWallet && totalAccounts > 0) ||
        (!newWallet &&
          (!totalAccounts ||
            currentChromeObj?.salt !== salt ||
            (await this.chromeStorageService.getPassKey()) !== passKey))
      ) {
        throw new AccountConflict('Wallet changed. Reopen the wallet before adding this account.');
      }
      // Publish the selection and its account together so other views never see a missing deck.
      await this.chromeStorageService.update({
        selectedAccount: keys.identityAddress,
        salt,
        version: CHROME_STORAGE_OBJECT_VERSION,
        showWelcome: false,
        deviceId: currentChromeObj?.deviceId ?? crypto.randomUUID(),
        accountNumber,
        accounts: {
          [keys.identityAddress]: {
            ...DEFAULT_ACCOUNT,
            network,
            storageConfig: defaultStorageConfig(chainOf(network)),
            name: `Account ${accountNumber}`,
            addresses: {
              bsvAddress: keys.walletAddress,
              identityAddress: keys.identityAddress,
              ordAddress: keys.ordAddress,
            },
            pubKeys: {
              bsvPubKey: keys.walletPubKey,
              ordPubKey: keys.ordPubKey,
              identityPubKey: keys.identityPubKey,
            },
            encryptedKeys,
            keyEpoch: currentChromeObj?.keyEpoch ?? 0,
            // Nothing to migrate in a brand-new account's storage.
            dataVersion: ACCOUNT_DATA_VERSION,
          },
        },
      });
      await this.chromeStorageService.setPassKey(passKey);
    });

  private getPassKeyAndSalt = async (password: string, isNewWallet: boolean) => {
    let salt: string | undefined;
    let passKey: string | undefined;

    if (!isNewWallet) {
      const isVerified = await this.verifyPassword(password);
      if (!isVerified) throw new Error('Unauthorized!');
      const { salt: existingSalt } = this.chromeStorageService.getCurrentAccountObject();
      salt = existingSalt;
      // verifyPassword stores passKey in session storage on success
      passKey = await this.chromeStorageService.getPassKey();
      if (!salt || !passKey) throw new Error('Credentials not found');
    } else {
      const acctObj = this.chromeStorageService.getCurrentAccountObject();
      salt = acctObj?.salt || generateRandomSalt();
      // A brand-new wallet can't have USB security on; if storage says it is,
      // refuse rather than write an account under a password-only key.
      passKey = await derivePassKey(password, salt, this.chromeStorageService.getUsbSecurity());
    }

    if (!salt) throw new Error('Salt not found');
    if (!passKey) throw new Error('Passkey not found');
    return { passKey, salt };
  };

  generateSeedAndStoreEncrypted = async (
    password: string,
    isNewWallet: boolean,
    mnemonic?: string,
    walletDerivation: string | null = null,
    ordDerivation: string | null = null,
    identityDerivation: string | null = null,
    importWallet?: SupportedWalletImports,
    network?: NetWork,
  ) => {
    const { passKey, salt } = await this.getPassKeyAndSalt(password, isNewWallet);
    const chosen = network ?? this.chromeStorageService.getNetwork();
    const paths = importPaths(importWallet, {
      payment: walletDerivation ?? undefined,
      ordinal: ordDerivation ?? undefined,
      identity: identityDerivation ?? undefined,
    });
    const keys = getKeys(mnemonic, paths.payment, paths.ordinal, paths.identity, chainOf(chosen));
    const encryptedKeys = await encrypt(JSON.stringify(keys), passKey);
    await this.storeEncryptedKeys(passKey, salt, keys, encryptedKeys, chosen, isNewWallet);
    // Import must not spend legacy UTXOs. They may include one-sat inscriptions.
    return keys;
  };

  generateKeysFromWifAndStoreEncrypted = async (
    password: string,
    wifs: WifKeys,
    isNewWallet: boolean,
    network?: NetWork,
  ) => {
    const { passKey, salt } = await this.getPassKeyAndSalt(password, isNewWallet);
    const chosen = network ?? this.chromeStorageService.getNetwork();
    const keys = getKeysFromWifs(wifs, chainOf(chosen));
    const encryptedKeys = await encrypt(JSON.stringify(keys), passKey);
    await this.storeEncryptedKeys(passKey, salt, keys as Keys, encryptedKeys, chosen, isNewWallet);
    return keys;
  };

  retrieveKeys = async (password?: string): Promise<Keys | Partial<Keys>> => {
    // Verify password before decrypting any key material
    if (password) {
      const isVerified = await this.verifyPassword(password);
      if (!isVerified) throw new Error('Unauthorized!');
    }

    const { account } = this.chromeStorageService.getCurrentAccountObject();
    if (!account) throw new Error('No account found!');
    const { encryptedKeys } = account;
    const passKey = await this.chromeStorageService.getPassKey();
    try {
      if (!encryptedKeys || !passKey) throw new Error('No keys found!');
      const d = await decrypt(encryptedKeys, passKey);
      const keys: Keys = JSON.parse(d);

      const prefix = addressPrefixOf(account.network);
      const walletAddr = Utils.toBase58Check(Utils.fromBase58Check(keys.walletAddress).data as number[], [prefix]);

      const ordAddr = Utils.toBase58Check(Utils.fromBase58Check(keys.ordAddress).data as number[], [prefix]);

      this.bsvAddress = walletAddr;
      this.ordAddress = ordAddr;
      this.bsvPubKey = keys.walletPubKey;
      this.ordPubKey = keys.ordPubKey;

      // identity address not available with wif or 1sat import
      if (keys.identityAddress) {
        const identityAddr = Utils.toBase58Check(Utils.fromBase58Check(keys.identityAddress).data as number[], [
          prefix,
        ]);

        this.identityAddress = identityAddr;
        this.identityPubKey = keys.identityPubKey;
      }

      return Object.assign({}, keys, {
        ordAddress: ordAddr,
        walletAddress: walletAddr,
      });
    } catch (error) {
      console.error('Error in retrieveKeys:', error instanceof Error ? error.message : 'Unknown error');
      throw new Error('Failed to retrieve keys');
    }
  };

  retrievePrivateKeyMap = async (password?: string): Promise<Map<string, PrivateKey>> => {
    const keys = await this.retrieveKeys(password);
    const pkMap = new Map<string, PrivateKey>();
    if (keys.walletAddress && keys.walletWif) pkMap.set(keys.walletAddress, PrivateKey.fromWif(keys.walletWif));
    if (keys.ordAddress && keys.ordWif) pkMap.set(keys.ordAddress, PrivateKey.fromWif(keys.ordWif));
    if (keys.identityAddress && keys.identityWif) pkMap.set(keys.identityAddress, PrivateKey.fromWif(keys.identityWif));
    return pkMap;
  };

  verifyPassword = async (password: string): Promise<boolean> => {
    return this.chromeStorageService.verifyPassword(password);
  };
}
