// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;
contract HealthVault {
 address public immutable patient; address public immutable administrator; address public immutable doctor;
 mapping(address=>bool) public registeredDoctor; mapping(address=>uint256) public expiresAt;
 struct Record {bytes32 digest; string cid; address uploader;}
 Record[] private records;
 event RecordUploaded(uint256 indexed id,address indexed actor,bytes32 digest);
 event ConsentChanged(address indexed patient,address indexed doctor,uint256 expiresAt);
 event RecordViewed(uint256 indexed id,address indexed actor);
 constructor(address p,address[] memory providers,address a){
  require(p!=address(0)&&a!=address(0)&&p!=a&&providers.length>0,"Invalid accounts");patient=p;administrator=a;doctor=providers[0];
  for(uint i=0;i<providers.length;i++){address d=providers[i];require(d!=p&&d!=a&&d!=address(0)&&!registeredDoctor[d],"Invalid provider");registeredDoctor[d]=true;}
 }
 function setConsent(address d,uint256 minutesAllowed) external {
  require(msg.sender==patient,"Patient only");require(registeredDoctor[d],"Unknown provider");
  require(minutesAllowed==0||minutesAllowed==5||minutesAllowed==10||minutesAllowed==20||minutesAllowed==30||minutesAllowed==60,"Invalid duration");
  expiresAt[d]=minutesAllowed==0?0:block.timestamp+minutesAllowed*60;emit ConsentChanged(patient,d,expiresAt[d]);
 }
 function canAccess(address actor) public view returns(bool){return actor==patient||(registeredDoctor[actor]&&expiresAt[actor]>block.timestamp);}
 function upload(bytes32 digest,string calldata cid) external returns(uint256 id){
  require(canAccess(msg.sender),"Consent required");require(digest!=bytes32(0),"Invalid digest");id=records.length;records.push(Record(digest,cid,msg.sender));emit RecordUploaded(id,msg.sender,digest);
 }
 function count() external view returns(uint256){return records.length;}
 function anchor(uint256 id) external view returns(bytes32,string memory){require(canAccess(msg.sender),"Consent required");Record memory r=records[id];return(r.digest,r.cid);}
 function logView(uint256 id) external {require(canAccess(msg.sender),"Consent required");require(id<records.length,"Unknown record");emit RecordViewed(id,msg.sender);}
}
